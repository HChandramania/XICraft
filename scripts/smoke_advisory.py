"""Phase 5D: two synthetic HTTP advisory workflows, at most two Groq attempts.

Shares the migration smoke's persistent six-attempt lifetime ledger. No retries,
no source acquisition, no credentials in artifacts, no production setting edits.
"""
import argparse
from dataclasses import replace
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.ai.client import GroqClient, AIProviderError
from backend.app.ai.config import AISettings
from backend.app.ai.service import AIService
from backend.app.provider import ProviderSettings, utcnow
from backend.app.scenarios import scenario


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--authorized-phase5d", action="store_true", required=True)
    parser.parse_args()
    settings = replace(AISettings.from_env(), retries=0, request_limit=2)
    if AIService(settings).availability() != "configured":
        raise SystemExit("BLOCKED: AI must be enabled with server credentials and verified unpaid access; zero requests.")
    directory = Path("data/unapproved/phase4-smoke")
    directory.mkdir(parents=True, exist_ok=True)
    lock = directory / "run.lock"
    with lock.open("x"):
        pass
    try:
        ledger = directory / "requests.json"
        record = json.loads(ledger.read_text()) if ledger.exists() else {"attempts": 0, "runs": []}
        if record["attempts"] > 4:
            raise SystemExit("BLOCKED: fewer than two lifetime attempts remain; zero requests.")
        usage = []

        class MeasuredClient(GroqClient):
            async def _request(self, body, timeout):
                value = await super()._request(body, timeout)
                raw = value.get("usage") if isinstance(value, dict) else None
                usage.append({k: raw[k] for k in ("prompt_tokens", "completion_tokens", "total_tokens")
                              if isinstance(raw.get(k), int)} if isinstance(raw, dict) else None)
                return value

            def generate(self, prompt, schema, timeout):
                if record["attempts"] >= 6:
                    raise AIProviderError("request_budget_exhausted")
                record["attempts"] += 1
                ledger.write_text(json.dumps(record, indent=2), encoding="utf-8")
                return super().generate(prompt, schema, timeout)

        with TestClient(create_app(provider_settings=ProviderSettings(enabled=False), ai_settings=settings,
                                   ai_provider=MeasuredClient(settings))) as client:
            demo = scenario("S02")
            simulation = client.post("/api/v1/simulations", json={
                "snapshot": demo.snapshot.model_dump(mode="json"), "controlled_team_id": "Aster",
                "alternative": demo.suggested_alternative.model_dump(mode="json"), "runs": 2000, "seed": 20261205})
            simulation.raise_for_status()
            sid = simulation.headers["X-XICraft-Simulation-Id"]
            for path, body in (("diagnose", {"snapshot_id": "demo:S02", "controlled_team_id": "Aster"}),
                               ("explain", {"simulation_id": sid})):
                before = len(usage)
                start = time.perf_counter()
                response = client.post("/api/v1/ai/" + path, json=body)
                response.raise_for_status()
                run = {"phase": "5D", "at_utc": utcnow().isoformat(), "workflow": path,
                       "model": settings.model, "latency_ms": (time.perf_counter()-start)*1000,
                       "token_usage": usage[-1] if len(usage) > before else None, "response": response.json()}
                record["runs"].append(run)
                ledger.write_text(json.dumps(record, indent=2), encoding="utf-8")
                print(json.dumps(run))
        print(json.dumps({"lifetime_attempts": record["attempts"], "phase5d_max_attempts": 2}))
    finally:
        lock.unlink()


if __name__ == "__main__":
    main()
