"""Fictional provider-shaped fixtures; no real provider data or network required."""
import copy
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.app.api import create_app
from backend.app.domain import MatchState
from backend.app.matches import (HistoricalStore, MatchContext, PitchProvider, SnapshotRegistry,
                                 digest, prepare_bundle)
from backend.app.normalization import historical_checkpoint, normalize_clock, statistic
from backend.app.provider import Acquisition, DataError, PitchClient, ProviderSettings, SharedCache

NOW = datetime(2026, 12, 5, 12, tzinfo=timezone.utc)


def fixture():
    positions = (11, 32, 34, 36, 38, 72, 74, 76, 78, 104, 106)
    sheets = {}
    for side in ("home", "away"):
        sheets[side] = {"formation": "4-4-2", "confirmed": True,
            "starters": [{"player_id": f"{side}-{i}", "name": f"Fictional {side} {i}", "position_id": p}
                         for i,p in enumerate(positions)],
            "subs": [{"player_id": f"{side}-bench", "name": f"Fictional {side} substitute", "position_id": 2}]}
    return {"match_id": "m_Ab1234", "live": True, "status": "started",
        "clock": {"period": "1H", "minute": 32, "added": 0, "elapsed_seconds": 1921, "display": "32'"},
        "home_team": {"id": "home", "name": "Fictional Home"},
        "away_team": {"id": "away", "name": "Fictional Away"},
        "score_home": 0, "score_away": 0, "lineups": sheets,
        "on_pitch": {s: [{**p, "status": "on_pitch"} for p in sheets[s]["starters"]] for s in sheets},
        "events": [], "stats": [{"key": "total_shots", "home": "0", "away": "3"}],
        "fetched_at": NOW.isoformat(), "age_seconds": 2, "stale": False}


def history():
    d = fixture()
    match = {k: d[k] for k in ("home_team", "away_team")}
    match.update(id=d["match_id"], league={"name": "Fictional league"}, score_home=9, score_away=8)
    lineups = {**d["lineups"], "match_id": d["match_id"]}
    events = {"match_id": d["match_id"], "events": [
        {"event_type": "substitution", "minute": 11, "minute_added": 0, "period": "FirstHalf",
         "team_id": "home", "player": {"id": "home-5"}, "sub_in_player": {"id": "home-bench"}},
        {"event_type": "goal", "minute": 45, "minute_added": 2, "period": "FirstHalf", "team_id": "away"},
        {"event_type": "goal", "minute": 80, "minute_added": 0, "period": "SecondHalf", "team_id": "home"}]}
    stats = {"match_id": d["match_id"], "periods": [{"period": "FirstHalf", "groups": [{"items": d["stats"]}]},
        {"period": "All", "groups": [{"items": [{"key": "total_shots", "home": "99", "away": "99"}]}]}]}
    shots = {"match_id": d["match_id"], "periods": [{"period": "FirstHalf", "shots": [
        {"team_id": "away", "expected_goals": v} for v in (.1, .2, .3)]},
        {"period": "SecondHalf", "shots": [{"future": "unread"}]}]}
    return match,lineups,events,stats,shots


def client_for(handler, **kwargs):
    return PitchClient(ProviderSettings(api_key="fictional-test-key", **kwargs),
                       transport=httpx.MockTransport(handler), sleep=lambda _: None)


class TransportTests(unittest.TestCase):
    def test_success_cache_authentication_and_quota(self):
        requests = []
        def handler(req):
            requests.append(req)
            return httpx.Response(200, json={"data": {"matches": []}}, headers={"X-Quota-Limit": "15000", "X-Quota-Remaining": "42"})
        with_client = client_for(handler)
        first = with_client.get("/date/2026-12-05?status=all")
        first.data["matches"].append("mutation")
        self.assertEqual(with_client.get("/date/2026-12-05?status=all").data["matches"], [])
        self.assertEqual(len(requests), 1)
        self.assertEqual(requests[0].headers["X-API-KEY"], "fictional-test-key")
        self.assertEqual(str(requests[0].url), "https://api.pitchapi.dev/v1/date/2026-12-05?status=all")
        self.assertEqual(with_client.quota["x-quota-remaining"], "42")
        self.assertNotIn("fictional-test-key", repr(with_client.settings))
        with_client.close()

    def test_auth_failures_no_retry(self):
        for status in (401,403):
            c=client_for(lambda _:httpx.Response(status, text="secret echoed"))
            with self.assertRaises(DataError) as caught:c.get("/matches/m_Ab1234/live")
            self.assertEqual(caught.exception.code,"PROVIDER_AUTHENTICATION_FAILED")
            self.assertEqual(c.requests,1)
            self.assertNotIn("secret",str(caught.exception))
            c.close()

    def test_rate_limit_no_retry(self):
        c=client_for(lambda _:httpx.Response(429,headers={"Retry-After":"3600"}))
        with self.assertRaises(DataError) as caught:c.get("/matches/m_Ab1234/live")
        self.assertEqual(caught.exception.code,"PROVIDER_RATE_LIMITED");self.assertEqual(c.requests,1)
        c.close()

    def test_timeout_and_network_retries_bounded(self):
        for exception in (httpx.ReadTimeout,httpx.ConnectError):
            def handler(req):raise exception("sensitive detail",request=req)
            c=client_for(handler)
            with self.assertRaises(DataError) as caught:c.get("/matches/m_Ab1234/live")
            self.assertEqual(c.requests,2);self.assertEqual(c.retries,1);self.assertEqual(c.failures,2)
            self.assertNotIn("sensitive",str(caught.exception));c.close()

    def test_service_retry_then_success(self):
        statuses=iter((503,200))
        c=client_for(lambda _:httpx.Response(next(statuses),json={"data":{}}))
        self.assertEqual(c.get("/matches/m_Ab1234/live").data,{})
        self.assertEqual(c.requests,2);self.assertEqual(c.failures,1);c.close()

    def test_invalid_json_schema_and_size(self):
        for body in (b'not-json',b'[]',b'{"data":[]}',b' '*2_000_001):
            c=client_for(lambda _:httpx.Response(200,content=body))
            with self.assertRaises(DataError) as caught:c.get("/matches/m_Ab1234/live")
            self.assertEqual(caught.exception.code,"PROVIDER_INVALID_RESPONSE");self.assertEqual(c.requests,1);c.close()

    def test_provider_cannot_echo_server_credential(self):
        c=client_for(lambda _:httpx.Response(200,json={"data":{"value":"fictional-test-key"}}))
        with self.assertRaises(DataError) as caught:c.get("/matches/m_Ab1234/live")
        self.assertNotIn("fictional-test-key",str(caught.exception));c.close()

    def test_redirect_and_invalid_request_not_followed(self):
        for status in (302,400,404):
            c=client_for(lambda _:httpx.Response(status,headers={"Location":"https://evil.invalid"}))
            with self.assertRaises(DataError):c.get("/matches/m_Ab1234/live")
            self.assertEqual(c.requests,1);c.close()

    def test_missing_disabled_credentials_and_path(self):
        for settings in (ProviderSettings(),ProviderSettings(api_key="key",enabled=False)):
            c=PitchClient(settings,transport=httpx.MockTransport(lambda _:self.fail("network called")))
            with self.assertRaises(DataError):c.get("/matches/m_Ab1234/live")
            self.assertEqual(c.requests,0);c.close()
        c=client_for(lambda _:self.fail("network called"))
        with self.assertRaises(DataError):c.get("/matches/../../secret")
        c.close()

    def test_budget_counts_retries(self):
        c=client_for(lambda _:httpx.Response(503),request_limit=1)
        with self.assertRaises(DataError):c.get("/matches/m_Ab1234/live")
        self.assertEqual(c.requests,1);c.close()

    def test_https_configuration_and_bounds(self):
        for args in ({"base_url":"http://example.com"},{"base_url":"https://key@example.com"},{"request_limit":31},{"detail_ttl":0}):
            with self.assertRaises(ValueError):ProviderSettings(**args)

    def test_concurrent_single_flight(self):
        def handler(_):time.sleep(.02);return httpx.Response(200,json={"data":{}})
        c=client_for(handler)
        with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(lambda _:c.get("/matches/m_Ab1234/live"),range(6)))
        self.assertEqual(c.requests,1);c.close()

    def test_cache_bounds_expiry_and_stale(self):
        now=[0.];cache=SharedCache(1,lambda:now[0])
        load=lambda:Acquisition({"value":1},NOW)
        cache.get("a",10,load);cache.get("b",10,load);self.assertEqual(list(cache.entries),["b"])
        now[0]=11
        def failed():raise DataError("PROVIDER_UNAVAILABLE","outage")
        self.assertTrue(cache.get("b",10,failed,stale_seconds=5).stale)
        now[0]=16
        with self.assertRaises(DataError):cache.get("b",10,failed,stale_seconds=5)


class NormalizationTests(unittest.TestCase):
    def detail(self,d):
        c=client_for(lambda _:httpx.Response(200,json={"data":d}))
        try:return PitchProvider(c).detail("m_Ab1234")
        finally:c.close()

    def test_mapping_and_formation_provenance(self):
        c=self.detail(fixture());self.assertTrue(c.eligible)
        s=c.checkpoint;self.assertEqual(s.minute,32);self.assertEqual(s.remaining_minutes,58)
        self.assertEqual(s.teams[0].evidence.shots,0);self.assertIsNone(s.teams[0].evidence.quality_sum)
        self.assertEqual(s.teams[0].starting_formation,"4-4-2");self.assertIsNone(s.teams[0].current_formation)
        self.assertEqual(s.source_type,"live");self.assertEqual(s.teams[0].original_plan.tactics.pressing,.5)
        self.assertNotIn("image_url",s.model_dump_json());self.assertIsNone(c.source_updated_at_utc)

    def test_missing_versus_zero_and_duplicate_stats(self):
        self.assertIsNone(statistic([],"total_shots","home"))
        self.assertEqual(statistic([{"key":"total_shots","home":"0"}]*2,"total_shots","home"),0)
        with self.assertRaises(DataError):statistic([{"key":"total_shots","home":"0"},{"key":"total_shots","home":"1"}],"total_shots","home")

    def test_missing_optional_statistics_use_explicit_prior(self):
        d=fixture();del d["stats"]
        context=self.detail(d)
        self.assertTrue(context.eligible)
        self.assertIsNone(context.checkpoint.teams[0].evidence.shots)
        self.assertTrue(context.checkpoint.assumptions)

    def test_added_time_future_and_unknown_event_semantics(self):
        d=fixture();d["clock"].update(minute=45,added=1,elapsed_seconds=2760)
        d["events"]=[{"type":"goal","minute":45,"added":2,"team_id":"home"}]
        self.assertFalse(self.detail(d).eligible)
        d=fixture();d["events"]=[{"type":"penalty_awarded","minute":20,"added":0,"team_id":"home"}]
        self.assertFalse(self.detail(d).eligible)

    def test_supported_clocks_and_added_time(self):
        for period,minute,added,seconds in (("1H",45,3,2880),("HT",45,0,2880),("2H",67,0,4021),("2H",90,4,5640)):
            d=fixture();d["clock"].update(period=period,minute=minute,added=added,elapsed_seconds=seconds)
            self.assertEqual(normalize_clock(d),(period,minute))

    def test_unsupported_statuses_and_clocks(self):
        for status in ("finished","not_started","suspended","abandoned","penalties"):
            d=fixture();d["status"]=status;self.assertFalse(self.detail(d).eligible)
        for changes in ({"period":"ET"},{"period":"2H","minute":12},{"elapsed_seconds":2},{"minute":32,"added":2}):
            d=fixture();d["clock"].update(changes);self.assertFalse(self.detail(d).eligible)

    def test_invalid_missing_field_stale_identity(self):
        d=fixture();del d["clock"]
        with self.assertRaises(DataError):self.detail(d)
        d=fixture();d["stale"]=True;self.assertFalse(self.detail(d).eligible)
        d=fixture();d["match_id"]="m_Other1";self.assertFalse(self.detail(d).eligible)

    def test_unconfirmed_unsupported_shape_and_counts(self):
        for field,value in (("confirmed",False),("formation","3-4-2-1")):
            d=fixture();d["lineups"]["home"][field]=value;self.assertFalse(self.detail(d).eligible)
        d=fixture();d["on_pitch"]["home"].pop();self.assertEqual(self.detail(d).eligibility_code,"UNSUPPORTED_PLAYER_COUNT")

    def test_live_substitution_and_source_reconciliation(self):
        d=fixture();d["events"]=[{"type":"substitution","minute":20,"added":0,"team_id":"home",
            "player_out":{"player_id":"home-5"},"player_in":{"player_id":"home-bench"}}]
        d["on_pitch"]["home"][5]={"player_id":"home-bench","status":"on_pitch"}
        c=self.detail(d);self.assertTrue(c.eligible)
        self.assertEqual(c.checkpoint.teams[0].players[5].player_id,"home-bench")
        d["on_pitch"]["home"][5]["player_id"]="home-5";self.assertFalse(self.detail(d).eligible)

    def test_dismissal_never_restored(self):
        d=fixture();d["events"]=[{"type":"red_card","minute":20,"added":0,"team_id":"home","player":{"player_id":"home-5"}}]
        self.assertEqual(self.detail(d).eligibility_code,"UNSUPPORTED_PLAYER_COUNT")

    def test_impossible_substitution_and_event_future(self):
        for out_id,in_id,minute in (("missing","home-bench",20),("home-5","missing",20),("home-5","home-bench",33)):
            d=fixture();d["events"]=[{"type":"substitution","minute":minute,"added":0,"team_id":"home",
                "player_out":{"player_id":out_id},"player_in":{"player_id":in_id}}]
            self.assertFalse(self.detail(d).eligible)

    def test_duplicate_stable_id_and_ambiguous_without_id(self):
        d=fixture();goal={"id":"goal-1","type":"goal","minute":10,"added":0,"team_id":"home"}
        d["events"]=[goal,copy.deepcopy(goal)];d["score_home"]=1
        self.assertTrue(self.detail(d).eligible)
        del goal["id"];d["events"]=[goal,copy.deepcopy(goal)];self.assertFalse(self.detail(d).eligible)

    def test_missing_goals_cannot_construct_inconsistent_score(self):
        d=fixture();d["score_home"]=1;self.assertFalse(self.detail(d).eligible)

    def test_historical_prefix_determinism_and_substitution(self):
        s=historical_checkpoint(*history(),NOW)
        self.assertEqual(s.score,(0,1));self.assertEqual(s.minute,45)
        self.assertEqual(s.teams[0].players[5].player_id,"home-bench")
        self.assertAlmostEqual(s.teams[1].evidence.quality_sum,.6)
        self.assertEqual(s,historical_checkpoint(*history(),NOW))

    def test_suffix_final_rating_mutation_isolation(self):
        inputs=history();before=historical_checkpoint(*inputs,NOW)
        inputs[0].update(score_home=999,score_away=999,status="poison")
        inputs[2]["events"][-1]={"period":"SecondHalf","future":"poison"}
        inputs[3]["periods"][-1]={"period":"All","future":"poison"}
        inputs[4]["periods"][-1]={"period":"SecondHalf","future":"poison"}
        inputs[1]["home"]["starters"][0]["rating"]=999
        self.assertEqual(before,historical_checkpoint(*inputs,NOW))

    def test_cross_match_missing_half_and_invalid_quality(self):
        for change in (lambda x:x[1].update(match_id="wrong"),lambda x:x[3].update(periods=[]),
                       lambda x:x[4]["periods"][0]["shots"][0].update(expected_goals=2)):
            inputs=history();change(inputs)
            with self.assertRaises(DataError):historical_checkpoint(*inputs,NOW)


class RegistryAndApiTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        bundle=prepare_bundle(*history(),retrieved_at=NOW,scenario_id="fictional-ht")
        self.path=Path(self.temp.name)/"fixture.json"
        self.path.write_text(json.dumps(bundle),encoding="utf8")
        self.store=HistoricalStore(self.temp.name)
        self.context=self.store.get("fictional-ht")

    def test_server_ids_immutability_bounds_expiry_and_missing(self):
        now=[0.];registry=SnapshotRegistry(1,10,lambda:now[0])
        one=registry.create(self.context);two=registry.create(self.context)
        self.assertNotEqual(one.snapshot_id,two.snapshot_id)
        with self.assertRaises(DataError) as caught:registry.get(one.snapshot_id)
        self.assertEqual(caught.exception.code,"SNAPSHOT_NOT_FOUND")
        with self.assertRaises(ValidationError):two.checkpoint.teams[0].score=9
        before=two.model_dump_json();registry.get(two.snapshot_id);self.assertEqual(before,two.model_dump_json())
        now[0]=11
        with self.assertRaises(DataError) as caught:registry.get(two.snapshot_id)
        self.assertEqual(caught.exception.code,"SNAPSHOT_EXPIRED")

    def test_bundle_integrity_missing_and_invalid(self):
        raw=json.loads(self.path.read_text());raw["checkpoint"]["minute"]=44
        self.path.write_text(json.dumps(raw));bad=HistoricalStore(self.temp.name)
        self.assertEqual(len(bad.contexts),0);self.assertEqual(len(bad.errors),1)
        self.assertEqual(len(HistoricalStore(self.temp.name+"missing").contexts),0)

    def test_continuation_absent_from_bundle(self):
        raw=json.loads(self.path.read_text());self.assertNotIn("events",raw);self.assertNotIn("continuation",raw)
        self.assertEqual(raw["checkpoint"]["score"],[0,1])
        self.assertNotIn("rating",json.dumps(raw))

    def test_credential_free_and_outage_replay(self):
        for settings in (ProviderSettings(enabled=False),ProviderSettings(api_key=""),ProviderSettings(api_key="test")):
            c=PitchClient(settings,transport=httpx.MockTransport(lambda req:(_ for _ in ()).throw(httpx.ReadTimeout("outage",request=req))),sleep=lambda _:None)
            with TestClient(create_app(provider_settings=settings,provider=PitchProvider(c),historical=self.store)) as api:
                self.assertEqual(api.get("/api/v1/matches/historical").json()["status"],"AVAILABLE")
                context=api.get("/api/v1/matches/historical/fictional-ht");self.assertEqual(context.status_code,200)
                created=api.post("/api/v1/matches/historical/fictional-ht/snapshot",json={});self.assertEqual(created.status_code,200)
                snapshot=created.json();self.assertEqual(api.get("/api/v1/snapshots/"+snapshot["snapshot_id"]).json(),snapshot)
                s=snapshot["checkpoint"]
                for team in s["teams"]:
                    body={"snapshot_id":snapshot["snapshot_id"],"controlled_team_id":team["team_id"],"alternative":team["original_plan"],"runs":20}
                    response=api.post("/api/v1/simulations",json=body)
                    self.assertEqual(response.status_code,200,response.text)
                    r=response.json();self.assertFalse(r["synthetic"]);self.assertEqual(r["source_type"],"historical")
                    self.assertEqual(r["baseline"],r["alternative"])
                    opponent=next(t for t in s["teams"] if t["team_id"]!=team["team_id"])
                    self.assertEqual(r["opposition_policy"]["fixed_plan"],opponent["original_plan"])
                self.assertEqual(c.requests,0)
            c.close()

    def test_clients_cannot_override_trusted_facts(self):
        with TestClient(create_app(provider_settings=ProviderSettings(enabled=False),historical=self.store)) as api:
            snapshot=api.post("/api/v1/matches/historical/fictional-ht/snapshot",json={}).json()
            base={"snapshot_id":snapshot["snapshot_id"],"controlled_team_id":"home", "alternative":snapshot["checkpoint"]["teams"][0]["original_plan"],"runs":1}
            for key in ("score","minute","opposition_policy","provenance","coefficients","snapshot","source_type"):
                self.assertEqual(api.post("/api/v1/simulations",json={**base,key:{}}).status_code,422)
            self.assertEqual(api.post("/api/v1/matches/historical/fictional-ht/snapshot",json={"snapshot_id":"client-id"}).status_code,422)
            self.assertEqual(api.post("/api/v1/simulations",json={**base,"snapshot_id":"missing"}).json()["error"]["code"],"SNAPSHOT_NOT_FOUND")
            self.assertEqual(api.get("/api/v1/matches/historical/missing").status_code,404)
            self.assertEqual(api.get("/api/v1/matches/live").json()["status"],"PROVIDER_UNAVAILABLE")

    def test_synthetic_context_cannot_claim_provider_or_checkpoint_category(self):
        raw=self.context.checkpoint.model_dump(mode="json")
        with self.assertRaises(ValidationError):MatchState.model_validate(raw)
        raw.update(source_type="synthetic",source_provider="xicraft-synthetic",provider_match_id=None)
        with self.assertRaises(ValidationError):MatchState.model_validate(raw)

    def test_live_api_same_engine_and_future_update_independence(self):
        d=fixture();c=client_for(lambda _:httpx.Response(200,json={"data":d}))
        provider=PitchProvider(c)
        with TestClient(create_app(provider=provider,historical=self.store)) as api:
            detail=api.get("/api/v1/matches/live/m_Ab1234");self.assertTrue(detail.json()["eligible"])
            snapshot=api.post("/api/v1/matches/live/m_Ab1234/snapshot",json={}).json()
            d["score_home"]=99
            c.cache.entries.clear()
            self.assertFalse(api.get("/api/v1/matches/live/m_Ab1234").json()["eligible"])
            self.assertEqual(api.get("/api/v1/snapshots/"+snapshot["snapshot_id"]).json(),snapshot)
            t=snapshot["checkpoint"]["teams"][0]
            body={"snapshot_id":snapshot["snapshot_id"],"controlled_team_id":t["team_id"],"alternative":t["original_plan"],"runs":20}
            response=api.post("/api/v1/simulations",json=body)
            self.assertEqual(response.status_code,200,response.text);self.assertEqual(response.json()["source_type"],"live")
            self.assertEqual(response.json()["baseline"],response.json()["alternative"])
        c.close()

    def test_historical_replay_after_empty_live_and_provider_outage(self):
        for handler in (lambda _:httpx.Response(200,json={"data":{"matches":[]}}),
                        lambda _:httpx.Response(503),lambda _:httpx.Response(429)):
            c=client_for(handler)
            with TestClient(create_app(provider=PitchProvider(c),historical=self.store)) as api:
                api.get("/api/v1/matches/live")
                before=c.requests
                snapshot=api.post("/api/v1/matches/historical/fictional-ht/snapshot",json={}).json()
                t=snapshot["checkpoint"]["teams"][0]
                result=api.post("/api/v1/simulations",json={"snapshot_id":snapshot["snapshot_id"],
                    "controlled_team_id":t["team_id"],"alternative":t["original_plan"],"runs":1})
                self.assertEqual(result.status_code,200);self.assertEqual(c.requests,before)
            c.close()


class DiscoveryTests(unittest.TestCase):
    def test_empty_results_and_partial_coverage(self):
        c=client_for(lambda _:httpx.Response(200,json={"data":{"matches":[]}}))
        p=PitchProvider(c);r=p.discover();self.assertEqual(r["fixtures"],[])
        self.assertEqual(r["status"],"NO_LIVE_MATCHES_VERIFIED");self.assertTrue(r["partial"])
        p.discover();self.assertEqual(c.requests,1);c.close()

    def test_date_misclassification_verified_through_live_endpoint(self):
        d=fixture()
        row={"id":d["match_id"],"status":"not_started","time_utc":NOW.isoformat(),"league":{"name":"Fictional"}}
        c=client_for(lambda req:httpx.Response(200,json={"data":{"matches":[row]}} if "/date/" in req.url.path else {"data":d}))
        with patch("backend.app.matches.utcnow",return_value=NOW):r=PitchProvider(c).discover()
        self.assertEqual(len(r["fixtures"]),1);self.assertEqual(c.requests,2);c.close()

    def test_scheduled_completed_not_labelled_live(self):
        for status in ("not_started","finished"):
            d=fixture();d.update(live=False,status=status)
            row={"id":d["match_id"],"status":"started","time_utc":NOW.isoformat()}
            c=client_for(lambda req:httpx.Response(200,json={"data":{"matches":[row]}} if "/date/" in req.url.path else {"data":d}))
            with patch("backend.app.matches.utcnow",return_value=NOW):r=PitchProvider(c).discover()
            self.assertEqual(r["fixtures"],[]);c.close()

    def test_provider_failures_and_invalid_listing(self):
        for response in (httpx.Response(401),httpx.Response(200,json={"data":{}})):
            c=client_for(lambda _:response);r=PitchProvider(c).discover()
            self.assertFalse(r["provider_available"]);self.assertEqual(r["fixtures"],[]);c.close()
