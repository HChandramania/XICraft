"""Explicit Groq six-attempt Phase 4 smoke; independently authored synthetic inputs only."""
from pathlib import Path
import argparse
import json
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.app.ai.client import GroqClient, AIProviderError
from backend.app.ai.config import AISettings
from backend.app.ai.evidence import diagnosis, explanation
from backend.app.ai.service import AIService
from backend.app.domain import MatchState
from backend.app.provider import utcnow
from backend.app.scenarios import scenario
from backend.app.schemas import SimulationRequest
from backend.app.service import run_simulation


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--authorized-phase4", action="store_true", required=True)
    args = parser.parse_args()
    settings = AISettings.from_env()
    if AIService(settings).availability() != "configured":
        print("PENDING: enable AI with credentials and verified unpaid/free-tier access; no requests made.")
        return
    directory = Path("data/unapproved/phase4-smoke")
    directory.mkdir(parents=True, exist_ok=True)
    lock = directory / "run.lock"
    # Exclusive file creation prevents simultaneous scripts from bypassing the shared cap.
    with lock.open("x"):
        pass
    try:
        ledger = directory / "requests.json"
        record = json.loads(ledger.read_text()) if ledger.exists() else {"attempts": 0, "runs": []}
        class ReservedClient:
            def generate(self, prompt, schema, timeout):
                if record["attempts"] >= 6:
                    raise AIProviderError("request_budget_exhausted")
                record["attempts"] += 1
                ledger.write_text(json.dumps(record, indent=2), encoding="utf-8")
                return GroqClient(settings).generate(prompt, schema, timeout)
        service = AIService(settings, ReservedClient())
        demo = scenario("S02")
        incomplete = demo.snapshot.model_dump()
        incomplete["teams"][0]["evidence"] = {"shots": None}
        bundles = [diagnosis(demo.snapshot, "Aster", external_eligible=True),
                   diagnosis(MatchState.model_validate(incomplete), "Aster", external_eligible=True)]
        for key, positive in (("S02", True), ("S04", False)):
            source = scenario(key)
            plan = source.suggested_alternative
            if positive:
                plan = plan.model_copy(update={"tactics": plan.tactics.model_copy(update={"width": .5, "mentality": 1, "tempo": 1})})
            result = run_simulation(SimulationRequest(snapshot=source.snapshot, controlled_team_id="Aster", alternative=plan))
            bundles.append(explanation(result, f"synthetic-smoke-{key}", external_eligible=True))
        for bundle in bundles:
            if record["attempts"] >= 6:
                break
            start = time.perf_counter()
            response = service.analyze(bundle)
            record["runs"].append({"at_utc": utcnow().isoformat(), "model": settings.model,
                "analysis_type": bundle.analysis_type, "latency_ms": (time.perf_counter()-start)*1000,
                "response": response.model_dump(mode="json"), "token_usage": None,
                "token_usage_note": "Transport does not retain provider usage; token usage unavailable."})
            ledger.write_text(json.dumps(record, indent=2), encoding="utf-8")
            print(json.dumps(record["runs"][-1], ensure_ascii=True))
        print(f"Persisted Phase 4 attempts used: {record['attempts']}/6. Manually review every output before claiming quality.")
    finally:
        lock.unlink()


if __name__ == "__main__":
    main()
