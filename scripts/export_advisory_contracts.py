"""Offline fictional API advisory fixtures; Groq-labelled cases are test doubles."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.ai.client import AIProviderError
from backend.app.ai.config import AISettings
from backend.app.provider import ProviderSettings
from backend.app.scenarios import scenario


class ControlledProvider:
    def __init__(self, failure=None):
        self.failure = failure

    def generate(self, prompt, schema, timeout):
        if self.failure == "malformed":
            return "not JSON"
        if self.failure and self.failure != "unsupported":
            raise AIProviderError(self.failure)
        data = json.loads(prompt)
        value = {"sections": [{"section": name, "evidence_ids": list(dict.fromkeys(
            data["required"].get(name, []) + ids))[:5]} for name, ids in data["allowed_sections"].items()]}
        if self.failure == "unsupported":
            value["sections"][0]["evidence_ids"] = ["E999"]
        return json.dumps(value)


def fixtures():
    cases = {}
    for mode in ("disabled", "missing_credentials", "success", "timeout", "rate_limited", "provider_error", "malformed", "unsupported"):
        settings = AISettings(enabled=mode != "disabled", api_key="" if mode == "missing_credentials" else "fictional-test-only", free_tier_confirmed=True, retries=0)
        provider = ControlledProvider(None if mode in {"disabled", "missing_credentials", "success"} else mode)
        with TestClient(create_app(provider_settings=ProviderSettings(enabled=False), ai_settings=settings, ai_provider=provider)) as client:
            for team in ("Aster", "Birch"):
                response = client.post("/api/v1/ai/diagnose", json={"snapshot_id": "demo:S02", "controlled_team_id": team})
                response.raise_for_status()
                cases[f"{mode}_{team}"] = response.json()
            if mode == "success":
                for name, controls in (("attacking", {"mentality": 1, "tempo": 1}), ("defensive", {"mentality": 0, "line": 0})):
                    demo = scenario("S02")
                    plan = demo.suggested_alternative.model_dump(mode="json")
                    plan["tactics"].update(controls)
                    sim = client.post("/api/v1/simulations", json={"snapshot": demo.snapshot.model_dump(mode="json"), "controlled_team_id": "Aster", "alternative": plan, "runs": 40, "seed": 19})
                    sim.raise_for_status()
                    response = client.post("/api/v1/ai/explain", json={"simulation_id": sim.headers["X-XICraft-Simulation-Id"]})
                    response.raise_for_status()
                    cases[name] = response.json()
    # Only nondeterministic diagnostic metadata is normalized; evidence remains untouched.
    for response in cases.values():
        response["metadata"]["generated_at_utc"] = "2026-12-06T00:00:00Z"
        response["metadata"]["timings_ms"] = {}
    return {"notice": "Fictional offline API fixtures. Groq source cases use a controlled test double, never a genuine external call.", "cases": cases}


if __name__ == "__main__":
    path = ROOT / "frontend/tests/fixtures/advisory-contracts.json"
    content = json.dumps(fixtures(), indent=2) + "\n"
    if "--check" in sys.argv:
        if path.read_text(encoding="utf-8") != content:
            raise SystemExit("Advisory fixtures differ from current offline API")
        print("Advisory fixtures match actual offline API; no external calls")
    else:
        path.write_text(content, encoding="utf-8")
        print("Exported offline advisory fixtures; no external calls")
