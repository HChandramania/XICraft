"""Prepare the single authorized local replay from retained Phase 0B.1 evidence; no HTTP."""
from datetime import datetime
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.app.matches import prepare_bundle


def main():
    source = ROOT / "data/raw/phase0b1"
    ledger = json.loads((source / "requests.json").read_text(encoding="utf8"))
    # Preserve actual acquisition time; no new provider retrieval is implied.
    retrieved = datetime.fromisoformat(ledger[7]["finished_at_utc"])
    resources = [json.loads((source / f"response-{n:02}.json").read_text(encoding="utf8"))["data"]
                 for n in (4,5,6,7,8)]
    bundle = prepare_bundle(*resources, retrieved_at=retrieved, scenario_id="universitario-huancayo-ht")
    destination = ROOT / "data/unapproved/phase2"
    destination.mkdir(parents=True, exist_ok=True)
    path = destination / "universitario-huancayo-ht.json"
    path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2)+"\n", encoding="utf8")
    print(json.dumps({"scenario_id": bundle["scenario_id"], "integrity_hash": bundle["integrity_hash"],
                      "output": str(path.relative_to(ROOT)), "usage": bundle["usage"]}))


if __name__ == "__main__":
    main()
