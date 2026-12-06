"""Deterministic fictional Phase 5C API fixtures; no acquisition or external AI."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.ai.config import AISettings
from backend.app.provider import ProviderSettings
from backend.app.scenarios import scenario


def fixtures():
    cases = {}
    with TestClient(create_app(provider_settings=ProviderSettings(enabled=False), ai_settings=AISettings(enabled=False))) as client:
        for key, sid, team_index, changed in (
            ("home_modified", "S02", 0, True), ("home_original", "S02", 0, False),
            ("away_modified", "S02", 1, True), ("late_modified", "S04", 0, True),
        ):
            demo = scenario(sid)
            team = demo.snapshot.teams[team_index]
            plan = team.original_plan.model_dump(mode="json")
            if changed:
                plan["tactics"]["width"] = 1
            request = {"snapshot": demo.snapshot.model_dump(mode="json"),
                       "controlled_team_id": team.team_id, "alternative": plan,
                       "seed": 20261205, "runs": 2000}
            response = client.post("/api/v1/simulations", json=request)
            response.raise_for_status()
            cases[key] = {"scenario_id": sid, "controlled_team_id": team.team_id,
                          "alternative": plan, "result": response.json(),
                          "simulation_id": response.headers["X-XICraft-Simulation-Id"]}
    return {"notice": "Independently authored fictional API results only, uncalibrated; no real-match data or external calls.", "cases": cases}


if __name__ == "__main__":
    path = ROOT / "frontend/tests/fixtures/simulation-contracts.json"
    content = json.dumps(fixtures(), indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        if path.read_text(encoding="utf-8") != content:
            raise SystemExit("Simulation fixtures differ from current local API")
        print("Simulation fixtures match actual offline API; no external calls")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        print("Exported fictional simulation API fixtures; no external calls")
