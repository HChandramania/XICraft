"""Local-only replay/snapshot/HTTP measurements. Provider transport is explicitly disabled."""
from datetime import datetime, timezone
import json
from pathlib import Path
import platform
import socket
import statistics
import sys
import threading
import time

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import httpx
import uvicorn
from backend.app.api import create_app
from backend.app.matches import HistoricalStore, SnapshotRegistry
from backend.app.provider import ProviderSettings
from backend.app.schemas import TrustedSimulationRequest
from backend.app.service import run_simulation


def measure(fn, repeats=5):
    values=[]
    for _ in range(repeats):
        started=time.perf_counter();fn();values.append(time.perf_counter()-started)
    return {"samples_seconds":values,"median_seconds":statistics.median(values),
            "min_seconds":min(values),"max_seconds":max(values)}


def main():
    settings=ProviderSettings(enabled=False)
    store=HistoricalStore(settings.bundle_directory)
    context=store.get("universitario-huancayo-ht")
    registry=SnapshotRegistry()
    snapshot=registry.create(context)
    team=snapshot.checkpoint.teams[1]
    request=TrustedSimulationRequest(snapshot=snapshot.checkpoint,controlled_team_id=team.team_id,
        alternative=team.original_plan,runs=2000)
    run_simulation(request)
    metrics={"historical_load":measure(lambda:HistoricalStore(settings.bundle_directory)),
             "historical_context_retrieval":measure(lambda:store.get("universitario-huancayo-ht")),
             "snapshot_creation":measure(lambda:registry.create(context)),
             "snapshot_retrieval":measure(lambda:registry.get(snapshot.snapshot_id)),
             "snapshot_simulation_service":measure(lambda:run_simulation(request))}
    app=create_app(provider_settings=settings,historical=store,registry=registry)
    listener=socket.socket();listener.bind(("127.0.0.1",0));listener.listen(128)
    server=uvicorn.Server(uvicorn.Config(app,log_level="error",lifespan="on"))
    thread=threading.Thread(target=server.run,kwargs={"sockets":[listener]},daemon=True);thread.start()
    smoke={}
    try:
        deadline=time.monotonic()+10
        while not server.started:
            if not thread.is_alive() or time.monotonic()>deadline:raise RuntimeError("Uvicorn failed to start")
            time.sleep(.01)
        with httpx.Client(base_url=f"http://127.0.0.1:{listener.getsockname()[1]}",trust_env=False,timeout=10) as http:
            for path in ("/health","/docs","/openapi.json","/api/v1/matches/live","/api/v1/matches/historical",
                         "/api/v1/matches/historical/universitario-huancayo-ht"):
                r=http.get(path);r.raise_for_status();smoke[path]=r.status_code
            created=http.post("/api/v1/matches/historical/universitario-huancayo-ht/snapshot",json={})
            created.raise_for_status();created=created.json()
            assert http.get("/api/v1/snapshots/"+created["snapshot_id"]).json()==created
            body={"snapshot_id":created["snapshot_id"],"controlled_team_id":team.team_id,
                  "alternative":team.original_plan.model_dump(mode="json"),"runs":2000,"seed":20261205}
            def simulate():
                r=http.post("/api/v1/simulations",json=body);r.raise_for_status();return r.json()
            response=simulate();assert response["baseline"]==response["alternative"]
            assert not response["synthetic"] and response["source_type"]=="historical"
            metrics["snapshot_simulation_http"]=measure(simulate)
            def get_history():
                r=http.get("/api/v1/matches/historical/universitario-huancayo-ht");r.raise_for_status()
            metrics["historical_context_http"]=measure(get_history)
            def make_snapshot():
                r=http.post("/api/v1/matches/historical/universitario-huancayo-ht/snapshot",json={});r.raise_for_status()
            metrics["snapshot_creation_http"]=measure(make_snapshot)
            validated=http.post("/api/v1/simulations/validate",json=body);validated.raise_for_status();assert validated.json()["valid"]
            smoke.update(snapshot_create=200,snapshot_get=200,snapshot_validate=200,snapshot_simulation=200)
            local=ROOT/"data/unapproved/phase2-examples";local.mkdir(parents=True,exist_ok=True)
            for filename,data in (("snapshot-response.json",created),("simulation-request.json",body),("simulation-response.json",response)):
                (local/filename).write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
    finally:
        server.should_exit=True;thread.join(5);listener.close()
        if thread.is_alive():raise RuntimeError("Server failed to stop")
    report={"recorded_at_utc":datetime.now(timezone.utc).isoformat(),"python":platform.python_version(),
            "runs":2000,"seed":20261205,"metrics":metrics,"smoke":smoke,
            "provider_requests":0,"notes":["Five local repetitions per measurement; no hosted latency guarantee.",
            "Real local replay data and API examples remain ignored and local-only.",
            "Provider disabled; real Uvicorn ephemeral loopback HTTP with lifespan startup/shutdown."]}
    (ROOT/"docs/backend/phase2-benchmarks.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf8")
    print(json.dumps(report,indent=2))


if __name__=="__main__":main()
