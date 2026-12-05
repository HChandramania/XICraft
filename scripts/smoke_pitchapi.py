"""Explicit bounded Phase 2 smoke. Persistent attempt reservations; no raw response retention."""
from dataclasses import replace
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.app.matches import PitchProvider
from backend.app.matches import SnapshotRegistry
from backend.app.provider import DataError, PitchClient, ProviderSettings
from backend.app.schemas import TrustedSimulationRequest
from backend.app.service import run_simulation


def main():
    selected_only = len(sys.argv) == 4 and sys.argv[1:3] == ["--authorized-phase2", "--selected-live"]
    if sys.argv[1:] != ["--authorized-phase2"] and not selected_only:
        raise SystemExit("Requires explicit --authorized-phase2; maximum 30 Phase 2 authenticated attempts")
    local = ROOT / "data/unapproved/phase2-smoke"
    local.mkdir(parents=True, exist_ok=True)
    path = local / "requests.json"
    ledger = json.loads(path.read_text(encoding="utf8")) if path.exists() else []
    def reserve(route, attempt):
        if len(ledger) >= 30:
            raise DataError("PROVIDER_UNAVAILABLE", "Persistent Phase 2 30-attempt cap exhausted")
        ledger.append({"number": len(ledger)+1,"path":route,"retry":attempt,
                       "reserved_at_utc":datetime.now(timezone.utc).isoformat()})
        path.write_text(json.dumps(ledger,indent=2),encoding="utf8")
    settings = replace(ProviderSettings.from_env(), retries=0)
    client = PitchClient(settings, before_attempt=reserve)
    provider = PitchProvider(client)
    results = {}
    try:
        if selected_only:
            selected = sys.argv[3]
            start=time.perf_counter();context=provider.detail(selected);results["cold_detail_seconds"]=time.perf_counter()-start
            results["selected_live"] = context.model_dump(mode="json")
            if context.eligible:
                start=time.perf_counter();snapshot=SnapshotRegistry().create(context);results["snapshot_creation_seconds"]=time.perf_counter()-start
                results["snapshot"]=snapshot.model_dump(mode="json")
                team=snapshot.checkpoint.teams[0]
                start=time.perf_counter()
                response=run_simulation(TrustedSimulationRequest(snapshot=snapshot.checkpoint,controlled_team_id=team.team_id,
                                                                 alternative=team.original_plan,runs=2000))
                results["simulation_seconds"]=time.perf_counter()-start
                results["simulation"]=response.model_dump(mode="json")
            return
        start=time.perf_counter(); results["discovery"]=provider.discover();results["cold_discovery_seconds"]=time.perf_counter()-start
        start=time.perf_counter();provider.discover();results["cached_discovery_seconds"]=time.perf_counter()-start
        day=datetime.now(timezone.utc).date().isoformat()
        all_rows=client.get(f"/date/{day}?status=all",settings.discovery_ttl).data.get("matches",[])
        played_rows=client.get(f"/date/{day}?status=played",settings.discovery_ttl).data.get("matches",[])
        verified_ids={r["match_id"] for r in results["discovery"].get("fixtures",[])}
        results["date_filter"]={"all_count":len(all_rows),"played_count":len(played_rows),
            "verified_live_missing_from_played":sorted(verified_ids-{r["id"] for r in played_rows}),
            "verified_live_status_in_all":{r["id"]:r.get("status") for r in all_rows if r["id"] in verified_ids}}
        if verified_ids:
            selected=sorted(verified_ids)[0]
            start=time.perf_counter();context=provider.detail(selected);results["detail_seconds"]=time.perf_counter()-start
            results["live_context"]={"match_id":selected,"eligible":context.eligible,
                "eligibility_code":context.eligibility_code,"eligibility_reason":context.eligibility_reason,
                "raw_clock":context.raw_clock}
            if context.checkpoint:
                results["live_context"]["score"]=context.checkpoint.score
        else:
            results["live_context"]={"status":"PENDING; no live match verified within bounded discovery"}
        # One selected historical fixture, no bulk or asset routes.
        historical=client.get("/matches/m_1zqjaw",15)
        results["historical_lookup"]={"match_id":historical.data.get("id"),"status":historical.data.get("status")}
    except DataError as exc:
        results["error"]={"code":exc.code,"message":exc.message}
    finally:
        results.update(requests_this_run=client.requests,failures_this_run=client.failures,
                       retries_this_run=client.retries,total_phase2_reserved_attempts=len(ledger),
                       quota=client.quota,network_seconds=client.timings,
                       finished_at_utc=datetime.now(timezone.utc).isoformat())
        filename = f"selected-live-{selected}.json" if selected_only else "summary.json"
        stamp=datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
        (local/f"run-{stamp}.json").write_text(json.dumps(results,indent=2),encoding="utf8")
        (local/filename).write_text(json.dumps(results,indent=2),encoding="utf8")
        client.close()
        compact={k:v for k,v in results.items() if k not in ("selected_live","snapshot","simulation")}
        if "selected_live" in results:
            compact["selected_live"]={k:results["selected_live"][k] for k in ("match_id","eligible","eligibility_code","eligibility_reason")}
        if "simulation" in results:
            compact["simulation"]={k:results["simulation"][k] for k in ("snapshot_id","source_type","runs","probability_delta_pp")}
        print(json.dumps(compact,indent=2))


if __name__ == "__main__":
    main()
