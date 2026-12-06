"""Export independently authored, credential-free Phase 5B contract fixtures.

No real football data, provider calls or replay packaging. --check verifies the
committed fixture against current Python models rather than silently rewriting it.
"""
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.app.catalog import catalog
from backend.app.domain import ProviderMatchState
from backend.app.matches import MatchContext, StoredSnapshot, digest
from backend.app.scenarios import scenario, summaries
from backend.app.schemas import ValidationRequest
from backend.app.service import validate_request
from backend.app.reported_stats import reported_statistics


def fixtures():
    demo = scenario("S02")
    instant = datetime(2026, 12, 6, tzinfo=timezone.utc)
    state = ProviderMatchState.model_validate({**demo.snapshot.model_dump(),
        "snapshot_id": "snapshot-fictional-contract", "source_type": "historical",
        "source_provider": "pitchapi", "provider_match_id": "fictional-provider-match",
        "retrieved_at_utc": instant})
    context = MatchContext(match_id=state.provider_match_id, eligible=True, checkpoint=state,
        retrieved_at_utc=instant, provider_stale=False,
        consistency="Independently authored fictional provider-shaped test context, not real replay.")
    stored = StoredSnapshot(snapshot_id=state.snapshot_id, checkpoint=state, context=context,
        created_at_utc=instant, expires_at_utc=instant + timedelta(hours=2),
        content_hash=digest(state.model_dump(mode="json")))
    return {"notice": "Independently authored fictional contracts only; not acquired provider data or a playable real replay bundle.",
        "demos": {key: scenario(key).model_dump(mode="json") for key in ("S02", "S04")},
        "summaries": [s.model_dump(mode="json") for s in summaries()],
        "catalogue": catalog().model_dump(mode="json"),
        "reported_stats": reported_statistics([
            {"key": "BallPossesion", "home": "58", "away": "42"},
            {"key": "total_shots", "home": "7", "away": "15"},
            {"key": "ShotsOnTarget", "home": "0", "away": "6"},
            {"key": "expected_goals", "home": "0.64", "away": "1.92"},
        ]).model_dump(mode="json"),
        "context": context.model_dump(mode="json"), "stored": stored.model_dump(mode="json"),
        "validation": validate_request(ValidationRequest(snapshot=demo.snapshot,
            controlled_team_id=demo.suggested_controlled_team_id,
            alternative=demo.suggested_alternative)).model_dump(mode="json")}


if __name__ == "__main__":
    path = ROOT / "frontend/tests/fixtures/core-contracts.json"
    content = json.dumps(fixtures(), indent=2, ensure_ascii=False) + "\n"
    if "--check" in sys.argv:
        if path.read_text(encoding="utf-8") != content:
            raise SystemExit("Frontend contract fixtures differ from current backend models")
        print("Frontend fixtures match current backend models; no external requests")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        print("Exported fictional frontend contract fixtures; no external requests")
