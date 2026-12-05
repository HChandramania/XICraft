"""Local-only Phase 1 measurements, real Uvicorn smoke and generated API examples."""
from contextlib import ExitStack
from datetime import datetime, timezone
from pathlib import Path
import json
import platform
import socket
import statistics
import sys
import threading
import time
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import httpx
import uvicorn
from fastapi.testclient import TestClient
from backend.app import engine
from backend.app.api import create_app
from backend.app.config import COEFFICIENTS, NUMERICAL_CONFIG
from backend.app.schemas import SimulationRequest
from backend.app.service import run_simulation
from scripts.feasibility.simulation import monte_carlo as kernel


def measure(function, repeats=5):
    timings = []
    for _ in range(repeats):
        start = time.perf_counter()
        function()
        timings.append(time.perf_counter() - start)
    return {"median_seconds": statistics.median(timings), "min_seconds": min(timings),
            "max_seconds": max(timings), "repetitions": repeats}


def main():
    app = create_app()
    client = TestClient(app)
    demo = client.get("/api/v1/demo/scenarios/S02").json()
    body = {"snapshot": demo["snapshot"], "controlled_team_id": demo["suggested_controlled_team_id"],
            "alternative": demo["suggested_alternative"], "seed": 20261205, "runs": 2000}
    request = SimulationRequest.model_validate(body)
    snapshot, plan = engine.numerical_inputs(request.snapshot, request.controlled_team_id, request.alternative)
    baseline = engine.estimate(snapshot, NUMERICAL_CONFIG)
    changed, ledger = engine.apply(snapshot, plan, baseline, NUMERICAL_CONFIG, COEFFICIENTS)
    result = run_simulation(request)  # warmup, not counted
    metrics = {}
    metrics["request_validation"] = measure(lambda: SimulationRequest.model_validate_json(json.dumps(body)))
    metrics["baseline_and_tactics"] = measure(lambda: engine.apply(snapshot, plan, engine.estimate(snapshot, NUMERICAL_CONFIG), NUMERICAL_CONFIG, COEFFICIENTS))
    metrics["full_kernel_comparison"] = measure(lambda: engine.simulate(request.snapshot, request.controlled_team_id, request.alternative, seed=request.seed, runs=request.runs))
    # Isolate sampling/stream setup/summary overhead without editing the reference.
    # Every reused value is computed above using identical inputs/configuration.
    raw = engine.simulate(request.snapshot, request.controlled_team_id, request.alternative, seed=request.seed, runs=request.runs)
    with ExitStack() as stack:
        for name, value in (("estimate", baseline), ("apply", (changed, ledger)), ("validate", None),
                            ("implementation_hash", raw["implementation_hash"]), ("digest", "benchmark-only")):
            stack.enter_context(patch.object(kernel, name, return_value=value))
        stack.enter_context(patch.object(kernel, "analytical", side_effect=lambda params, *_: raw["analytical_baseline"] if params == baseline else raw["analytical_alternative"]))
        metrics["monte_carlo_with_precomputed_preparation"] = measure(lambda: kernel.compare(snapshot, plan,
            coefficients=COEFFICIENTS, config=NUMERICAL_CONFIG, expected_snapshot_hash="benchmark-only", seed=request.seed, runs=request.runs))
    metrics["sensitivity_27_cases"] = measure(lambda: engine.sensitivity_report(request.snapshot, request.controlled_team_id, request.alternative))
    metrics["response_serialization"] = measure(result.model_dump_json)
    metrics["full_application_service"] = measure(lambda: run_simulation(request))

    listener = socket.socket()
    listener.bind(("127.0.0.1", 0))
    listener.listen(128)
    port = listener.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error", lifespan="off"))
    thread = threading.Thread(target=server.run, kwargs={"sockets": [listener]}, daemon=True)
    thread.start()
    try:
        deadline = time.monotonic() + 10
        while not server.started:
            if not thread.is_alive() or time.monotonic() > deadline:
                raise RuntimeError("Local Uvicorn failed to start")
            time.sleep(.01)
        with httpx.Client(base_url=f"http://127.0.0.1:{port}", trust_env=False, timeout=10) as http:
            smoke = {}
            for path in ("/health", "/docs", "/openapi.json", "/api/v1/catalog/tactics", "/api/v1/demo/scenarios", "/api/v1/demo/scenarios/S02"):
                response = http.get(path)
                response.raise_for_status()
                smoke[path] = response.status_code
            validation_body = {k: v for k, v in body.items() if k not in ("seed", "runs")}
            response = http.post("/api/v1/simulations/validate", json=validation_body)
            response.raise_for_status()
            assert response.json()["valid"]
            smoke["POST /api/v1/simulations/validate"] = response.status_code

            def api_call():
                response = http.post("/api/v1/simulations", json=body)
                response.raise_for_status()
                return response.json()

            actual = api_call()
            assert actual == result.model_dump(mode="json")
            smoke["POST /api/v1/simulations"] = 200
            metrics["end_to_end_loopback_http"] = measure(api_call)
            for key in ("S02", "S04"):
                fixture = http.get(f"/api/v1/demo/scenarios/{key}").json()
                for team in fixture["snapshot"]["teams"]:
                    response = http.post("/api/v1/simulations", json={"snapshot": fixture["snapshot"],
                        "controlled_team_id": team["team_id"], "alternative": team["original_plan"], "runs": 20})
                    response.raise_for_status()
                    assert response.json()["baseline"] == response.json()["alternative"]
            smoke["both_scenarios_both_sides_noop"] = "PASS"
    finally:
        server.should_exit = True
        thread.join(5)
        listener.close()
        if thread.is_alive():
            raise RuntimeError("Local benchmark server did not stop")

    output = Path("docs/backend/examples")
    output.mkdir(parents=True, exist_ok=True)
    for filename, data in (("simulation-request.json", body), ("simulation-response.json", actual)):
        (output / filename).write_text(json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    report = {"recorded_at_utc": datetime.now(timezone.utc).isoformat(), "python_version": platform.python_version(),
        "platform": platform.platform(), "runs": 2000, "seed": request.seed, "scenario": "S02", "warmup_calls": 1,
        "metrics": metrics, "smoke": smoke, "response_bytes": len(result.model_dump_json().encode()),
        "phase0d_reported_comparison_plus_sensitivity_seconds": .130770,
        "notes": ["All HTTP uses an ephemeral loopback Uvicorn listener; no provider or LLM calls.",
                  "Sampling isolation precomputes validation, estimates, rule effects, analytical references and hashes; includes stream setup and branch summaries.",
                  "Mock-call overhead is included in the isolated sampling timing; full kernel timing is unmodified.",
                  "Five warm local measurements do not establish hosted latency, cold starts or public load capacity."]}
    Path("docs/backend/phase1-benchmarks.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
