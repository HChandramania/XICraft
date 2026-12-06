"""Catalogue extension uses existing role rules, never source-shape substitution."""
from collections import Counter
import copy
import unittest
from typing import get_args

import httpx
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.ai.config import AISettings
from backend.app.catalog import catalog
from backend.app.domain import Formation
from backend.app.matches import PitchProvider
from backend.app.provider import PitchClient, ProviderSettings
from backend.app.scenarios import scenario
from backend.app.schemas import SimulationRequest
from backend.app.service import run_simulation
from scripts.feasibility.simulation.contracts import FORMATIONS
from scripts.feasibility.simulation.candidate_rules import allocation
from test_provider import fixture


class FormationExtensionTests(unittest.TestCase):
    def test_catalogue_schema_role_counts_and_rows_agree(self):
        self.assertEqual(set(get_args(Formation)), set(FORMATIONS))
        entry = next(f for f in catalog().formations if f.formation_id == "3-4-2-1")
        self.assertEqual(tuple(s.role for s in entry.slots),
                         ("GK", "CB", "CB", "CB", "WB", "CM", "CM", "WB", "AM", "AM", "ST"))
        self.assertEqual([count for _, count in sorted(Counter(s.y for s in entry.slots).items())], [1, 3, 4, 2, 1])
        self.assertEqual({s.slot for s in entry.slots}, set(range(11)))
        self.assertTrue(all(0 <= s.x <= 1 and 0 <= s.y <= 1 for s in entry.slots))

    def test_new_shape_uses_conserved_roles_and_reproduces_without_mutation(self):
        demo = scenario("S02")
        plan = demo.snapshot.teams[0].original_plan.model_copy(update={"formation": "3-4-2-1"})
        resources = allocation(plan.to_kernel())
        self.assertAlmostEqual(resources.cover + resources.central + resources.wide + resources.box, 1)
        before = demo.snapshot.model_dump(mode="json")
        request = SimulationRequest(snapshot=demo.snapshot, controlled_team_id="Aster", alternative=plan, runs=40, seed=19)
        first = run_simulation(request)
        self.assertEqual(first, run_simulation(request))
        self.assertNotEqual(first.baseline.parameters, first.alternative.parameters)
        self.assertTrue(first.rule_ledger)
        self.assertEqual(first.opposition_policy.fixed_plan, demo.snapshot.teams[1].original_plan)
        self.assertEqual(demo.snapshot.model_dump(mode="json"), before)

    def test_provider_original_and_opposition_shape_remain_exact_and_no_change_equal(self):
        raw = fixture()
        raw["lineups"]["away"]["formation"] = "3-4-2-1"
        positions = (11, 32, 34, 36, 62, 64, 66, 68, 92, 96, 106)
        for player, position in zip(raw["lineups"]["away"]["starters"], positions):
            player["position_id"] = position
        raw["on_pitch"]["away"] = [{**p, "status": "on_pitch"} for p in raw["lineups"]["away"]["starters"]]
        transport = httpx.MockTransport(lambda _: httpx.Response(200, json={"data": copy.deepcopy(raw)}))
        provider_client = PitchClient(ProviderSettings(api_key="fictional-test-only"), transport=transport)
        try:
            client = TestClient(create_app(provider=PitchProvider(provider_client), ai_settings=AISettings()))
            detail = client.get("/api/v1/matches/live/m_Ab1234").json()
            self.assertTrue(detail["eligible"])
            self.assertEqual(detail["checkpoint"]["teams"][1]["starting_formation"], "3-4-2-1")
            self.assertIsNone(detail["checkpoint"]["teams"][1]["current_formation"])
            stored = client.post("/api/v1/matches/live/m_Ab1234/snapshot", json={}).json()
            for index in (0, 1):
                team = stored["checkpoint"]["teams"][index]
                body = {"snapshot_id": stored["snapshot_id"], "controlled_team_id": team["team_id"],
                        "alternative": team["original_plan"], "runs": 40, "seed": 19}
                response = client.post("/api/v1/simulations", json=body)
                self.assertEqual(response.status_code, 200, response.text)
                result = response.json()
                self.assertEqual(result["baseline"], result["alternative"])
                self.assertEqual(result["opposition_policy"]["fixed_plan"], stored["checkpoint"]["teams"][1-index]["original_plan"])
            self.assertEqual(client.get("/api/v1/snapshots/" + stored["snapshot_id"]).json()["checkpoint"], stored["checkpoint"])
        finally:
            provider_client.close()
