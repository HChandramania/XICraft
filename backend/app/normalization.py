"""Allowlisted checkpoint projection. Later historical periods are never model inputs."""
from __future__ import annotations

from datetime import datetime
from dataclasses import replace
from itertools import groupby
import hashlib
import json
import math

from pydantic import ValidationError
from scripts.feasibility.checkpoint import Boundary, Incident, reconstruct
from scripts.feasibility.simulation.contracts import FORMATIONS
from .domain import (Assignment, CheckpointStatistics, PlayerState, ProviderMatchState,
                     Provenance, TacticalConfig, TeamState)
from .provider import DataError

VERSION = "pitchapi-checkpoint-v1"
PLAYER_CHANGE_ORDERING_VERSION = "disjoint-player-changes-v1"
ASSUMPTIONS = (
    "Uncalibrated model; neutral .5 tactics and team profiles, equal-strength priors are assumed.",
    "Reported starting formation supplies nominal model slots; current formation is unknown.",
    "Substitute inherits outgoing nominal slot as a modelling assumption, not a verified current position.",
    "Role eligibility is an assumed editor constraint; no player ability attributes are inferred.",
    "Regulation horizon is 90 minutes; added time is retained in provenance but omitted from exposure/horizon.",
    "External xG model training cutoff and calibration are unknown.",
)


def fail(code: str, message: str):
    raise DataError(code, message, 422)


def integer(value, label: str, maximum: int = 200) -> int:
    if type(value) is not int or not 0 <= value <= maximum:
        fail("MATCH_CONTEXT_INCONSISTENT", f"Invalid {label}")
    return value


def normalize_clock(data: dict) -> tuple[str, int]:
    clock = data["clock"]
    period = clock["period"]
    if data.get("live") is not True or data["status"] not in ("started", "halftime"):
        fail("UNSUPPORTED_MATCH_PERIOD", "Match is outside supported live regulation play")
    minute = integer(clock["minute"], "match minute", 120)
    added = integer(clock["added"], "added time", 30)
    elapsed = integer(clock["elapsed_seconds"], "elapsed seconds", 9000)
    if period == "HT":
        if minute != 45:
            fail("MATCH_CONTEXT_INCONSISTENT", "Halftime clock is inconsistent")
        return period, 45
    if period not in ("1H", "2H"):
        fail("UNSUPPORTED_MATCH_PERIOD", "Extra time, shootouts and unknown periods are unsupported")
    low, high = (0, 45) if period == "1H" else (45, 90)
    if not low <= minute <= high or (added and minute != high):
        fail("MATCH_CONTEXT_INCONSISTENT", "Period, minute and added time disagree")
    # Only absolute regulation-minute clocks are supported; never infer from retrieval time.
    if not minute * 60 <= elapsed < (minute + added + 1) * 60:
        fail("MATCH_CONTEXT_INCONSISTENT", "Elapsed clock semantics cannot be reconciled")
    return period, minute


def statistic(rows: list, key: str, side: str) -> int | None:
    values = [r.get(side) for r in rows if r.get("key") == key]
    if not values:
        return None
    if any(v is None for v in values):
        if all(v is None for v in values):
            return None
        fail("MATCH_CONTEXT_INCONSISTENT", "Conflicting statistic coverage")
    parsed = []
    for value in values:
        if isinstance(value, bool) or not str(value).isdigit():
            fail("MATCH_CONTEXT_INCONSISTENT", "Invalid checkpoint count")
        parsed.append(integer(int(value), "checkpoint count"))
    if len(set(parsed)) != 1:
        fail("MATCH_CONTEXT_INCONSISTENT", "Duplicate statistic keys disagree")
    return parsed[0]


def provenance(field: str, category: str, match_id: str, method: str | None = None):
    return Provenance(field=field, category=category, source_ref=f"pitchapi:{match_id}:{VERSION}", method=method)


def normalize(match: dict, lineups: dict, events: list, *, period: str, minute: int,
              retrieved_at: datetime, stats: list, score: tuple[int, int] | None,
              historical: bool, shots: list | None = None, on_pitch: dict | None = None) -> ProviderMatchState:
    """Inputs must be one live document or separately verified historical resources."""
    try:
        return _normalize(match, lineups, events, period=period, minute=minute,
                          retrieved_at=retrieved_at, stats=stats, score=score,
                          historical=historical, shots=shots, on_pitch=on_pitch)
    except DataError:
        raise
    except (KeyError, TypeError, ValueError, ValidationError):
        fail("MATCH_CONTEXT_INCONSISTENT", "Required checkpoint fields or player sequences are invalid")


def _normalize(match, lineups, events, *, period, minute, retrieved_at, stats, score,
               historical, shots, on_pitch):
    match_id = match.get("match_id", match.get("id"))
    identities = [match[side + "_team"] for side in ("home", "away")]
    team_ids = [t["id"] for t in identities]
    starters, ordered, rosters, shapes = {}, {}, {}, {}
    for side, tid in zip(("home", "away"), team_ids):
        sheet = lineups[side]
        if sheet.get("confirmed") is not True:
            fail("LINEUP_UNAVAILABLE", "Confirmed starting lineups are required")
        shape = sheet["formation"]
        if shape not in FORMATIONS:
            fail("MATCH_NOT_ELIGIBLE", "Reported starting formation is outside the supported catalogue")
        shapes[tid] = shape
        # Provider position codes identify nominal starting grid order, not current tracking.
        rows = sorted(sheet["starters"], key=lambda p: p["position_id"])
        if len(rows) != 11 or len({p["position_id"] for p in rows}) != 11 or rows[0]["position_id"] != 11:
            fail("LINEUP_UNAVAILABLE", "Eleven unique nominal starting positions are required")
        ordered[tid] = [p["player_id"] for p in rows]
        starters[tid] = tuple(ordered[tid])
        roster = rows + sheet.get("subs", [])
        if len({p["player_id"] for p in roster}) != len(roster):
            fail("LINEUP_UNAVAILABLE", "Duplicate roster identity")
        rosters[tid] = {p["player_id"]: p for p in roster}
    incidents, goals, seen = [], [0, 0], {}
    for event in events:
        if historical:
            if event.get("period") != "FirstHalf":
                continue
            event_period, event_minute, added = 1, event["minute"], event["minute_added"]
            kind = event["event_type"]
        else:
            event_minute, added = event["minute"], event["added"]
            event_period = 1 if event_minute <= 45 else 2
            kind = event["type"]
            if kind not in ("goal", "own_goal", "yellow_card", "red_card", "second_yellow", "substitution"):
                fail("MATCH_CONTEXT_INCONSISTENT", "Unsupported live incident semantics")
            if event_minute > minute or (period == "1H" and event_period != 1):
                fail("MATCH_CONTEXT_INCONSISTENT", "Event occurs after the live clock")
        integer(event_minute, "incident minute", 120)
        integer(added, "incident added time", 30)
        # Hash only the allowlisted event projection, never ratings, images or suffix fields.
        tid = event.get("team_id")
        outgoing = (event.get("player_out") if not historical and kind == "substitution" else event.get("player")) or {}
        incoming = (event.get("sub_in_player") if historical else event.get("player_in")) or {}
        projection = [kind, event_minute, added, tid, outgoing.get("id", outgoing.get("player_id")),
                      incoming.get("id", incoming.get("player_id")), event.get("is_own_goal")]
        reference = "derived-" + hashlib.sha256(json.dumps(projection).encode()).hexdigest()
        source_id = event.get("id")
        if source_id is not None:
            if source_id in seen:
                if seen[source_id] != projection:
                    fail("MATCH_CONTEXT_INCONSISTENT", "Conflicting duplicate incident")
                continue
            seen[source_id] = projection
        elif reference in seen:
            fail("MATCH_CONTEXT_INCONSISTENT", "Duplicate incident without stable source identity")
        else:
            seen[reference] = projection
        if tid not in team_ids:
            fail("MATCH_CONTEXT_INCONSISTENT", "Unknown event team")
        if kind in ("goal", "own_goal", "penalty"):
            if historical and kind != "goal":
                fail("MATCH_CONTEXT_INCONSISTENT", "Unsupported historical scoring event")
            own = kind == "own_goal" or event.get("is_own_goal") is True
            index = team_ids.index(tid)
            goals[1 - index if own else index] += 1
        if kind in ("substitution", "redcard", "red_card", "secondyellow", "second_yellow"):
            out_id, in_id = projection[4:6]
            if kind == "substitution" and (in_id not in rosters[tid] or in_id in starters[tid]):
                fail("MATCH_CONTEXT_INCONSISTENT", "Incoming player is not an unused confirmed substitute")
            incidents.append(Incident(reference, Boundary(event_period, (event_minute + added) * 60000, 0),
                                       "substitution" if kind == "substitution" else "dismissal", tid, out_id,
                                       in_id if kind == "substitution" else None))
            if kind == "substitution":
                if out_id not in ordered[tid]:
                    fail("MATCH_CONTEXT_INCONSISTENT", "Outgoing player is inactive")
                ordered[tid][ordered[tid].index(out_id)] = in_id
    # Reconstruction sorts incidents; reject unsorted provider player changes rather than assume array order.
    if incidents != sorted(incidents, key=lambda e: e.boundary):
        fail("MATCH_CONTEXT_INCONSISTENT", "Player incident order is unsupported")
    # Disjoint changes commute: their final active set AND nominal slot mapping
    # are independent of order. Shared-player changes still need source ordering.
    canonical, batched = [], False
    for _, values in groupby(incidents, key=lambda e: (e.boundary.period, e.boundary.elapsed_ms)):
        batch = list(values)
        if len(batch) > 1:
            participants = [pid for event in batch for pid in (event.player_out, event.player_in) if pid is not None]
            if len(participants) != len(set(participants)):
                fail("MATCH_CONTEXT_INCONSISTENT", "Dependent same-minute player changes lack verified order")
            batched = True
        # This is a deterministic processing ordinal, NOT observed chronology.
        canonical.extend(replace(event, boundary=Boundary(event.boundary.period, event.boundary.elapsed_ms, index))
                         for index, event in enumerate(sorted(batch, key=lambda e: e.event_id)))
    incidents = canonical
    state = reconstruct(starters, incidents, Boundary(1 if historical or period in ("1H", "HT") else 2, 120*60000, 9999))
    active = dict(state.on_pitch)
    if not state.eligible_11v11:
        fail("UNSUPPORTED_PLAYER_COUNT", "Only eleven versus eleven intervention is supported; "
             f"checkpoint has {len(active[team_ids[0]])} home and {len(active[team_ids[1]])} away players.")
    if historical:
        score = tuple(goals)
    elif score != tuple(goals):
        fail("MATCH_CONTEXT_INCONSISTENT", "Live score and complete event score do not reconcile")
    if on_pitch is not None:
        for side, tid in zip(("home", "away"), team_ids):
            rows = on_pitch[side]
            if len(rows) != 11:
                fail("UNSUPPORTED_PLAYER_COUNT", "Source current player count is unsupported")
            if {p["player_id"] for p in rows} != set(active[tid]) or any(p["status"] != "on_pitch" for p in rows):
                fail("MATCH_CONTEXT_INCONSISTENT", "Source current XI disagrees with reconstructed incidents")
    teams = []
    for index, (side, tid) in enumerate(zip(("home", "away"), team_ids)):
        count = statistic(stats, "total_shots", side)
        quality_sum = coverage = None
        if shots is not None:
            selected = [s for s in shots if s["team_id"] == tid]
            if count is None or count != len(selected):
                fail("MATCH_CONTEXT_INCONSISTENT", "Shot rows and checkpoint totals disagree")
            values = [s.get("expected_goals") for s in selected]
            if any(v is not None and (type(v) not in (float, int) or not math.isfinite(v) or not 0 <= v <= 1) for v in values):
                fail("MATCH_CONTEXT_INCONSISTENT", "Invalid shot-level xG")
            valid = [v for v in values if v is not None]
            if valid or not selected:
                quality_sum, coverage = sum(valid), len(valid)
        roles = FORMATIONS[shapes[tid]]
        players = []
        for slot, pid in enumerate(ordered[tid]):
            role = roles[slot]
            eligibility = (("GK",) if role == "GK" else
                           ("CB", "FB", "WB", "DM") if role in ("CB", "FB") else
                           ("ST", "W", "AM", "CM") if role == "ST" else
                           ("DM", "CM", "AM", "W", "WB", "FB"))
            players.append(PlayerState(player_id=pid, display_name=rosters[tid][pid]["name"], position=role,
                eligible_positions=eligibility,
                provenance=(provenance("identity", "observed", match_id),
                            provenance("position/eligible_positions", "assumed", match_id, ASSUMPTIONS[1] + " " + ASSUMPTIONS[2]))))
        teams.append(TeamState(team_id=tid, display_name=identities[index]["name"], score=score[index],
            players=tuple(players), starting_formation=shapes[tid],
            original_plan=TacticalConfig(formation=shapes[tid], assignments=tuple(Assignment(slot=i, player_id=p.player_id) for i,p in enumerate(players))),
            evidence=CheckpointStatistics(shots=count, quality_sum=quality_sum, shots_with_quality=coverage, category="checkpoint"),
            provenance=(provenance("identity/starting_formation", "observed", match_id),
                          provenance("score/players/evidence", "derived", match_id, "Checkpoint-only incidents and scoped shot evidence" +
                                     (f"; {PLAYER_CHANGE_ORDERING_VERSION}: disjoint simultaneous changes commute, canonical processing does not establish source chronology" if batched else "")),
                        provenance("original_plan/profile", "assumed", match_id, ASSUMPTIONS[0]),
                        provenance("current_formation", "unknown", match_id))))
    return ProviderMatchState(snapshot_id="unregistered-checkpoint", source_type="historical" if historical else "live",
        provider_match_id=match_id, competition=match.get("league", {}).get("name", "Competition unavailable"),
        match_status="halftime" if period == "HT" else "in_play", period=period, minute=minute,
        remaining_minutes=90-minute, score=score, teams=tuple(teams), retrieved_at_utc=retrieved_at,
        provenance=(provenance("identity/clock/score", "derived" if historical else "observed", match_id),
                    provenance("minute/remaining_minutes", "derived", match_id, ASSUMPTIONS[4]),
                    provenance("statistics", "derived", match_id, "FirstHalf only" if historical else "Whole match through live document checkpoint; aggregate xG unused without shot coverage")),
        missing_data=("Verified current formations, actual tactical intent, player abilities and independent source freshness unknown.",
                      "Shots-on-target are display evidence only; aggregate live xG is excluded without verified coverage."),
        assumptions=ASSUMPTIONS + (("Disjoint same-time player changes use canonical processing; their source chronology is not inferred. "
                                   f"Policy: {PLAYER_CHANGE_ORDERING_VERSION}.",) if batched else ()))


def historical_checkpoint(match: dict, lineups: dict, events: dict, stats: dict, shots: dict,
                          retrieved_at: datetime) -> ProviderMatchState:
    try:
        if any(d["match_id"] != match["id"] for d in (lineups, events, stats, shots)):
            fail("MATCH_CONTEXT_INCONSISTENT", "Historical resource identities disagree")
        selected_stats = [p for p in stats["periods"] if p["period"] == "FirstHalf"]
        selected_shots = [p for p in shots["periods"] if p["period"] == "FirstHalf"]
        if len(selected_stats) != 1 or len(selected_shots) != 1:
            fail("MATCH_CONTEXT_INCONSISTENT", "Unique first-half coverage is required")
        ids = {match[side+"_team"]["id"] for side in ("home", "away")}
        shot_rows = selected_shots[0]["shots"]
        if any(s["team_id"] not in ids for s in shot_rows):
            fail("MATCH_CONTEXT_INCONSISTENT", "Unknown shot team")
        shot_ids = [s["id"] for s in shot_rows if s.get("id") is not None]
        if len(set(shot_ids)) != len(shot_ids):
            fail("MATCH_CONTEXT_INCONSISTENT", "Duplicate shot identity")
        rows = [r for g in selected_stats[0]["groups"] for r in g["items"]]
        return normalize(match, lineups, events["events"], period="HT", minute=45,
                         retrieved_at=retrieved_at, stats=rows, score=None, historical=True,
                         shots=selected_shots[0]["shots"])
    except (KeyError, TypeError, ValueError):
        fail("MATCH_CONTEXT_INCONSISTENT", "Historical checkpoint schema is invalid")
