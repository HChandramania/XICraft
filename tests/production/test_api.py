"""In-process HTTP tests; deny outbound network across each synthetic flow."""
import copy
import os
from concurrent.futures import ThreadPoolExecutor
import threading
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.config import Settings
from backend.app.schemas import SimulationRequest, SimulationResult
from backend.app.service import run_simulation


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.client = TestClient(self.app, raise_server_exceptions=False)
        demo = self.client.get("/api/v1/demo/scenarios/S02").json()
        self.body = {"snapshot": demo["snapshot"], "controlled_team_id": demo["suggested_controlled_team_id"],
                     "alternative": demo["suggested_alternative"], "runs": 40, "seed": 19}

    def test_health_catalog_and_demo_summaries(self):
        self.assertEqual(self.client.get("/health").json()["mode"], "synthetic, optional live and local historical replay")
        catalogue = self.client.get("/api/v1/catalog/tactics").json()
        self.assertEqual(len(catalogue["formations"]), 6)
        for formation in catalogue["formations"]:
            self.assertEqual(len(formation["slots"]), 11)
            self.assertEqual(len({s["slot"] for s in formation["slots"]}), 11)
        scenarios = self.client.get("/api/v1/demo/scenarios").json()
        self.assertEqual(len(scenarios), 2)
        self.assertTrue(all(s["synthetic"] for s in scenarios))
        self.assertGreater(self.client.get("/api/v1/demo/scenarios/S04").json()["snapshot"]["minute"], 45)

    def test_valid_and_invalid_tactical_validation_without_simulation(self):
        body = {k: v for k, v in self.body.items() if k not in ("seed", "runs")}
        with patch("backend.app.engine.simulate", side_effect=AssertionError("must not run")):
            self.assertTrue(self.client.post("/api/v1/simulations/validate", json=body).json()["valid"])
            body["controlled_team_id"] = "unknown"
            response = self.client.post("/api/v1/simulations/validate", json=body)
            self.assertEqual(response.status_code, 200)
            self.assertFalse(response.json()["valid"])
            self.assertTrue(response.json()["errors"])

    def test_simulation_schema_and_direct_service_agreement(self):
        response = self.client.post("/api/v1/simulations", json=self.body)
        self.assertEqual(response.status_code, 200, response.text)
        parsed = SimulationResult.model_validate(response.json())
        self.assertEqual(parsed, run_simulation(SimulationRequest.model_validate(self.body)))
        self.assertIn("not provider-verified", parsed.snapshot_authority)

    def test_invalid_tactics_simulation_returns_consistent_error(self):
        body = copy.deepcopy(self.body)
        body["controlled_team_id"] = "missing"
        response = self.client.post("/api/v1/simulations", json=body)
        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()["error"]["code"], "invalid_tactics")

    def test_unknown_scenario_and_route(self):
        for path in ("/api/v1/demo/scenarios/absent", "/absent"):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 404)
            self.assertEqual(response.json()["error"]["code"], "not_found")

    def test_strict_ranges_coefficient_overrides_and_provider_masquerade(self):
        cases = [dict(runs=10001), dict(runs=0), dict(seed=-1), dict(coefficients={"structure_rate": 1}),
                 dict(config={}), dict(model_version="synthetic-shot-0c.1"), dict(snapshot_hash="trusted")]
        for update in cases:
            response = self.client.post("/api/v1/simulations", json={**self.body, **update})
            self.assertEqual(response.status_code, 422, update)
        for update in ({"source_type": "live"}, {"source_provider": "pitchapi"}, {"provider_match_id": "real"}):
            body = copy.deepcopy(self.body)
            body["snapshot"].update(update)
            self.assertEqual(self.client.post("/api/v1/simulations", json=body).status_code, 422)

    def test_errors_redact_submitted_data_and_exceptions(self):
        body = {**self.body, "secret-marker": "PRIVATE_VALUE_DO_NOT_ECHO"}
        response = self.client.post("/api/v1/simulations", json=body)
        self.assertNotIn("PRIVATE_VALUE_DO_NOT_ECHO", response.text)
        with patch("backend.app.api.run_simulation", side_effect=RuntimeError("credential=PRIVATE_VALUE_DO_NOT_ECHO")):
            response = self.client.post("/api/v1/simulations", json=self.body)
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("PRIVATE_VALUE_DO_NOT_ECHO", response.text)
        self.assertNotIn("Traceback", response.text)
        response = self.client.post("/api/v1/simulations", content="not JSON")
        self.assertEqual(response.status_code, 422)

    def test_body_size_limit_including_streamed_payload(self):
        client = TestClient(create_app(Settings(max_body_bytes=1024)))
        for content in (b"x" * 1025, iter((b"x" * 512, b"y" * 513))):
            response = client.post("/api/v1/simulations", content=content)
            self.assertEqual(response.status_code, 413)

    def test_no_credentials_or_external_network_needed(self):
        # Windows asyncio creates a loopback socketpair when its event loop starts.
        # Start the in-process portal first, then deny ALL connects/DNS in the flow.
        with patch.dict(os.environ, {}, clear=True), TestClient(create_app()) as client:
            with patch("socket.socket.connect", side_effect=AssertionError("external network forbidden")), patch("socket.getaddrinfo", side_effect=AssertionError("DNS forbidden")):
                self.assertEqual(client.get("/api/v1/demo/scenarios/S02").status_code, 200)
                self.assertEqual(client.post("/api/v1/simulations", json=self.body).status_code, 200)

    def test_openapi_and_cors(self):
        schema = self.client.get("/openapi.json").json()
        self.assertIn("SimulationResult", schema["components"]["schemas"])
        self.assertTrue({"/health", "/api/v1/catalog/tactics", "/api/v1/demo/scenarios",
                         "/api/v1/demo/scenarios/{scenario_id}", "/api/v1/simulations/validate",
                         "/api/v1/simulations"}.issubset(schema["paths"]))
        response = self.client.get("/health", headers={"Origin": "https://untrusted.example"})
        self.assertNotIn("access-control-allow-origin", response.headers)
        client = TestClient(create_app(Settings(cors_origins=("http://localhost:3000",))))
        self.assertEqual(client.get("/health", headers={"Origin": "http://localhost:3000"}).headers["access-control-allow-origin"], "http://localhost:3000")
        with self.assertRaises(ValueError):
            Settings(cors_origins=("*",))

    def test_concurrency_limit_and_slot_release(self):
        client = TestClient(create_app(Settings(max_concurrent_simulations=1)))
        entered, release = threading.Event(), threading.Event()
        real_service = run_simulation

        def slow(body):
            entered.set()
            if not release.wait(5):
                raise RuntimeError("test synchronization failed")
            return real_service(body)

        with ThreadPoolExecutor(2) as pool, patch("backend.app.api.run_simulation", side_effect=slow):
            first = pool.submit(client.post, "/api/v1/simulations", json=self.body)
            self.assertTrue(entered.wait(5))
            try:
                self.assertEqual(client.post("/api/v1/simulations", json=self.body).status_code, 503)
            finally:
                release.set()
            self.assertEqual(first.result().status_code, 200)
        self.assertEqual(client.post("/api/v1/simulations", json=self.body).status_code, 200)
