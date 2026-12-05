"""Offline checks of the ten saved Phase 0B.1 responses; no HTTP or numerical simulation."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path

from checkpoint import Boundary, Incident, reconstruct

LOCAL = Path(__file__).resolve().parents[2] / "data" / "raw" / "phase0b1"
VERSION = "pitchapi-research-0b1-1"


def response(number: int) -> dict:
    return json.loads((LOCAL / f"response-{number:02d}.json").read_text(encoding="utf-8"))["data"]


def historical_prefix(match: dict, lineups: dict, event_data: dict,
                      stats: dict, shots: dict) -> dict:
    """Halftime only. Never read final score or All/SecondHalf statistics into the view."""
    match_id = match["id"]
    if any(value["match_id"] != match_id for value in (lineups, event_data, stats, shots)):
        raise ValueError("Cross-match data")
    teams = [match[side + "_team"]["id"] for side in ("home", "away")]
    starters = {}
    for side, team in zip(("home", "away"), teams):
        sheet = lineups[side]
        if sheet.get("confirmed") is not True:
            raise ValueError("Predicted or unknown XI")
        starters[team] = [player["player_id"] for player in sheet["starters"]]
    events = [e for e in event_data["events"] if e["period"] == "FirstHalf"]
    # No source IDs/seconds/order field: derive local evidence refs, never claim source IDs.
    incidents = []
    evidence = []
    score = {team: 0 for team in teams}
    seen = set()
    incident_minutes = set()
    for ordinal, event in enumerate(events):
        encoded = json.dumps(event, sort_keys=True, separators=(",", ":"))
        reference = "derived-event-" + hashlib.sha256(encoded.encode()).hexdigest()
        if reference in seen:
            raise ValueError("No stable source event ID: ambiguous duplicate")
        seen.add(reference)
        team = event.get("team_id")
        if team not in teams:
            raise ValueError("Unknown incident team")
        kind = event["event_type"]
        if kind == "goal":
            beneficiary = next(t for t in teams if t != team) if event.get("is_own_goal") else team
            score[beneficiary] += 1
        if kind in ("substitution", "redcard", "red_card", "secondyellow", "second_yellow"):
            minute_key = (event["minute"], event["minute_added"])
            if minute_key in incident_minutes:
                raise ValueError("Same-minute player incidents lack verified source ordering")
            incident_minutes.add(minute_key)
            player_out = event.get("player", {}).get("id")
            player_in = event.get("sub_in_player", {}).get("id") if kind == "substitution" else None
            side = "home" if team == teams[0] else "away"
            bench = {player["player_id"] for player in lineups[side]["subs"]}
            if kind == "substitution" and player_in not in bench:
                raise ValueError("Incoming player not on confirmed bench")
            incidents.append(Incident(reference, Boundary(1, (event["minute"] + event["minute_added"]) * 60_000,
                                                         ordinal),
                                      "substitution" if kind == "substitution" else "dismissal",
                                      team, player_out, player_in))
        evidence.append({key: event[key] for key in ("event_type", "minute", "minute_added", "period", "team_id")})
    state = reconstruct(starters, incidents, Boundary(1, 120 * 60_000, 9999))
    # The large boundary selects already-filtered FirstHalf events; it is NOT a 120-minute exposure.
    first_stats = [p for p in stats["periods"] if p["period"] == "FirstHalf"]
    first_shots = [p for p in shots["periods"] if p["period"] == "FirstHalf"]
    if len(first_stats) != 1 or len(first_shots) != 1:
        raise ValueError("Missing/ambiguous first-half coverage")
    shot_rows = first_shots[0]["shots"]
    counts = {team: 0 for team in teams}
    xg = {team: 0.0 for team in teams}
    for shot in shot_rows:
        team = shot["team_id"]
        value = shot["expected_goals"]
        if team not in teams or isinstance(value, bool) or not isinstance(value, (int, float)) or not 0 <= value <= 1:
            raise ValueError("Invalid shot evidence")
        counts[team] += 1
        xg[team] += value
    all_totals = [item for group in first_stats[0]["groups"] for item in group["items"]
                  if item["key"] == "total_shots"]
    if not all_totals or any([int(item[side]) for side in ("home", "away")] != [counts[t] for t in teams]
                             for item in all_totals):
        raise ValueError("Shot-level and first-half team count mismatch")
    view = {"schema_version": VERSION, "match_id": match_id,
            "checkpoint": "end_of_FirstHalf", "clock_granularity": "minute_plus_added_time",
            "exact_half_duration_seconds": None, "score": score,
            "teams": [{"id": match[side + "_team"]["id"], "name": match[side + "_team"]["name"]}
                      for side in ("home", "away")],
            "starting_formations": {side: lineups[side]["formation"] for side in ("home", "away")},
            "verified_current_formations": None, "on_pitch": state.on_pitch,
            "statistics": first_stats[0], "shot_counts": counts, "xg_sum": xg,
            "events": evidence,
            "quality": {"11v11": state.eligible_11v11, "source_event_ids": "unavailable",
                        "exact_period_duration": "unknown", "upstream_rights": "pending"}}
    encoded = json.dumps(view, sort_keys=True, separators=(",", ":"))
    view["snapshot_hash"] = hashlib.sha256(encoded.encode()).hexdigest()
    return view


def main() -> None:
    ledger = json.loads((LOCAL / "requests.json").read_text(encoding="utf-8"))
    assert len(ledger) == 10 and all(r["status"] == 200 for r in ledger)
    before, after = response(3), response(9)
    for live in (before, after):
        assert live["live"] is True and live["status"] == "started"
        for side in ("home", "away"):
            sheet = live["lineups"][side]
            assert sheet["confirmed"] is True and len(sheet["starters"]) == 11
            active = live["on_pitch"][side]
            assert len(active) == 11 and len({p["player_id"] for p in active}) == 11
            assert all(p["status"] == "on_pitch" for p in active)
            assert {p["player_id"] for p in active} == {p["player_id"] for p in sheet["starters"]}
    assert after["clock"]["elapsed_seconds"] > before["clock"]["elapsed_seconds"]
    original = historical_prefix(response(4), response(5), response(6), response(7), response(8))
    match, events, stats, shots = [copy.deepcopy(response(i)) for i in (4, 6, 7, 8)]
    match.update(score_home=999, score_away=888, status="poisoned")
    for event in events["events"]:
        if event["period"] != "FirstHalf":
            event.clear()
            event.update(period="SecondHalf", event_type="poisoned")
    for period in stats["periods"]:
        if period["period"] != "FirstHalf":
            period["groups"] = [{"future": "poisoned"}]
    for period in shots["periods"]:
        if period["period"] != "FirstHalf":
            period["shots"] = [{"future": "poisoned"}]
    assert historical_prefix(match, response(5), events, stats, shots) == original
    summary = {"version": VERSION, "requests": len(ledger), "http_200": 10,
               "league_count": len(response(1)["leagues"]),
               "live_match": before["match_id"], "live_clock_seconds": [before["clock"]["elapsed_seconds"],
                                                                          after["clock"]["elapsed_seconds"]],
               "live_confirmed_11v11": True,
               "historical_match": original["match_id"], "historical_score": list(original["score"].values()),
               "historical_shots": list(original["shot_counts"].values()),
               "historical_on_pitch": [len(rows) for _, rows in original["on_pitch"]],
               "prefix_player_changes": sum(e["event_type"] == "substitution" for e in original["events"]),
               "suffix_mutation_invariance": "PASS", "snapshot_hash": original["snapshot_hash"]}
    (LOCAL / "historical-checkpoint.json").write_text(json.dumps(original, indent=2), encoding="utf-8")
    (LOCAL / "validation-summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
