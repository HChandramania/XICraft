"""Local StatsBomb research only; no simulation, public bundle or external AI payload."""

from __future__ import annotations

import argparse
import copy
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path

from checkpoint import Boundary, Incident, reconstruct
from inspect_sources import LOCAL, fetch

REVISION = "4b73468fc5b0f1950f9f66fada70ad3a4f9327cb"
MATCHES = (3857300, 3857284, 3857263)  # Verified in data/matches/43/106.json.
VERSION = "phase0b-research-1"


def milliseconds(timestamp: str) -> int:
    hours, minutes, seconds = timestamp.split(":")
    return round((int(hours) * 3600 + int(minutes) * 60 + float(seconds)) * 1000)


def checkpoint_view(metadata: dict, events: list[dict]) -> tuple[dict, dict]:
    """Project period-one allowlists; never accept lineup positions/full-match score fields."""
    prefix = sorted((e for e in events if e["period"] == 1), key=lambda e: e["index"])
    if not prefix or len({e["id"] for e in prefix}) != len(prefix):
        raise ValueError("Missing/duplicate prefix")
    if len({e["index"] for e in prefix}) != len(prefix):
        raise ValueError("Ambiguous source ordering")
    ends = [e for e in prefix if e["type"]["name"] == "Half End"]
    if not ends or max(e["index"] for e in ends) != prefix[-1]["index"]:
        raise ValueError("Unverified halftime boundary")
    end = ends[-1]
    cutoff = Boundary(1, milliseconds(end["timestamp"]), end["index"])
    starts = [e for e in prefix if e["type"]["name"] == "Starting XI"]
    if len(starts) != 2:
        raise ValueError("Both starting XIs required")
    teams = [(str(metadata[side][side + "_id"]), metadata[side][side + "_name"])
             for side in ("home_team", "away_team")]
    team_ids = [team for team, _ in teams]
    starters, formations, roles = {}, {}, {}
    for event in starts:
        team = str(event["team"]["id"])
        if team not in team_ids or team in starters:
            raise ValueError("Starting team mismatch")
        starters[team] = [str(p["player"]["id"]) for p in event["tactics"]["lineup"]]
        formations[team] = event["tactics"]["formation"]
        roles[team] = {str(p["player"]["id"]): p["position"]["name"]
                       for p in event["tactics"]["lineup"]}
        if sum(role == "Goalkeeper" for role in roles[team].values()) != 1:
            raise ValueError("Exactly one starting goalkeeper required")
    incidents = []
    score = {team: 0 for team in team_ids}
    stats = {team: {"shots": 0, "shots_with_xg": 0, "xg_sum": 0.0,
                    "passes": 0, "completed_passes": 0} for team in team_ids}
    possessions = {team: set() for team in team_ids}
    shifts = 0
    temporary_off: set[str] = set()
    for event in prefix:
        kind = event["type"]["name"]
        team = str(event["team"]["id"])
        boundary = Boundary(1, milliseconds(event["timestamp"]), event["index"])
        if team not in score:
            raise ValueError("Unknown event team")
        if kind == "Substitution":
            incidents.append(Incident(event["id"], boundary, "substitution", team,
                                      str(event["player"]["id"]),
                                      str(event["substitution"]["replacement"]["id"])))
        card = event.get("foul_committed", {}).get("card", {}).get("name")
        card = card or event.get("bad_behaviour", {}).get("card", {}).get("name")
        if card in ("Red Card", "Second Yellow"):
            incidents.append(Incident(event["id"], boundary, "dismissal", team,
                                      str(event["player"]["id"])))
        if kind == "Player Off":
            temporary_off.add(str(event["player"]["id"]))
        elif kind == "Player On":
            temporary_off.discard(str(event["player"]["id"]))
        if kind == "Tactical Shift":
            shifts += 1
        if kind == "Shot":
            stats[team]["shots"] += 1
            shot = event["shot"]
            xg = shot.get("statsbomb_xg")
            if xg is not None:
                if isinstance(xg, bool) or not isinstance(xg, (int, float)) or not math.isfinite(xg) or not 0 <= xg <= 1:
                    raise ValueError("Invalid observed xG")
                stats[team]["shots_with_xg"] += 1
                stats[team]["xg_sum"] += xg
            if shot["outcome"]["name"] == "Goal":
                score[team] += 1
        elif kind == "Own Goal Against":
            # Own Goal For is a mirror and must not be counted again.
            other = next(t for t in team_ids if t != team)
            score[other] += 1
        if kind == "Pass":
            stats[team]["passes"] += 1
            if "outcome" not in event["pass"]:
                stats[team]["completed_passes"] += 1
        possession_team = str(event.get("possession_team", {}).get("id"))
        if possession_team in possessions and event.get("possession") is not None:
            possessions[possession_team].add(event["possession"])
    players = reconstruct(starters, incidents, cutoff)
    if temporary_off:
        raise ValueError("Unresolved temporary absence: not verified 11v11")
    observed = [{"id": e["id"], "index": e["index"], "period": 1,
                 "timestamp": e["timestamp"], "type": e["type"]["name"]} for e in prefix]
    view = {
        "schema_version": VERSION, "source_type": "historical", "provider": "statsbomb",
        "provider_match_id": str(metadata["match_id"]), "teams": teams,
        "competition": {k: metadata["competition"][k] for k in ("competition_id", "competition_name")},
        "match_date": metadata["match_date"], "kick_off": metadata["kick_off"],
        "status": "historical_checkpoint", "period": 1,
        "clock": {"phase": "half_time", "period_elapsed_ms": cutoff.elapsed_ms,
                  "last_event_index": cutoff.sequence},
        "score": score, "starting_formations": formations, "verified_current_formations": None,
        "starting_roles": roles, "on_pitch": players.on_pitch, "statistics": stats,
        "possession_sequence_counts": {team: len(value) for team, value in possessions.items()},
        "applied_incidents": players.applied_event_ids,
        "substituted_out": players.substituted_out, "dismissed": players.dismissed,
        "evidence": observed,
        "assumptions": ["Starting positions are not verified current positions.",
                        "Possession sequence count is not time possession percentage.",
                        "External xG training cutoff unknown; no calibrated forecast claim."]}
    canonical = json.dumps(view, sort_keys=True, separators=(",", ":"))
    view["snapshot_hash"] = hashlib.sha256(canonical.encode()).hexdigest()
    summary = {"prefix_events": len(prefix), "half_end_events": len(ends),
               "cutoff_period_elapsed_ms": cutoff.elapsed_ms,
               "last_prefix_index": cutoff.sequence,
               "starting_counts": [len(starters[t]) for t in team_ids],
               "on_pitch_counts": [len(dict(players.on_pitch)[t]) for t in team_ids],
               "eligible_11v11": players.eligible_11v11,
               "substitutions": sum(e.kind == "substitution" for e in incidents),
               "dismissals": len(players.dismissed), "tactical_shifts": shifts,
               "checkpoint_score": [score[t] for t in team_ids],
               "starting_formations": [formations[t] for t in team_ids],
               "stats": [stats[t] for t in team_ids], "snapshot_hash": view["snapshot_hash"]}
    return view, summary


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Download bounded local research files, not publication")
    args = parser.parse_args()
    paths = [("competitions.json", "data/competitions.json"), ("106.json", "data/matches/43/106.json")]
    paths += [(f"{mid}-{kind}.json", f"data/{kind}/{mid}.json")
              for mid in MATCHES for kind in ("events", "lineups")]
    manifest = []
    for name, source in paths:
        path = LOCAL / name
        url = f"https://raw.githubusercontent.com/hudl/open-data/{REVISION}/{source}"
        if args.download:
            response = fetch(url)
            if response["status"] != 200:
                raise SystemExit(f"Research download failed: {source}; status {response['status']}")
            LOCAL.mkdir(parents=True, exist_ok=True)
            path.write_bytes(response["payload"])
        if not path.exists():
            raise SystemExit("Missing ignored local research data; consult rights report before --download")
        manifest.append({"local_file": name, "source_url": url,
                         "sha256": hashlib.sha256(path.read_bytes()).hexdigest()})
    metadata = json.loads((LOCAL / "106.json").read_text(encoding="utf-8"))
    summaries = []
    for mid in MATCHES:
        row = next(m for m in metadata if m["match_id"] == mid)
        events = json.loads((LOCAL / f"{mid}-events.json").read_text(encoding="utf-8"))
        lineups = json.loads((LOCAL / f"{mid}-lineups.json").read_text(encoding="utf-8"))
        view, summary = checkpoint_view(row, events)
        # Suffix and final metadata mutation: safe projection must be byte-identical.
        mutated = copy.deepcopy(events)
        for event in mutated:
            if event["period"] > 1:
                event.clear()
                event.update(period=2, index=-1, injected_future="not input")
        changed_metadata = copy.deepcopy(row)
        changed_metadata.update(home_score=999, away_score=888, match_status="poisoned")
        assert checkpoint_view(changed_metadata, mutated)[0] == view
        sheet_ids = {str(team["team_id"]): {str(p["player_id"]) for p in team["lineup"]} for team in lineups}
        assert all(set(players) <= sheet_ids[team] for team, players in view["on_pitch"])
        summary.update(match_id=mid, date=row["match_date"],
                       teams=[row["home_team"]["home_team_name"], row["away_team"]["away_team_name"]],
                       suffix_and_final_metadata_invariance="PASS", lineup_identity_check="PASS")
        # Actual continuation lives in a separate local file and never enters view.
        reveal = {"match_id": mid, "events": [e for e in events if e["period"] > 1]}
        (LOCAL / f"{mid}-reveal.json").write_text(json.dumps(reveal), encoding="utf-8")
        (LOCAL / f"{mid}-checkpoint.json").write_text(json.dumps(view), encoding="utf-8")
        summaries.append(summary)
    report = {"inspected_at_utc": datetime.now(timezone.utc).isoformat(), "revision": REVISION,
              "normalizer_version": VERSION, "purpose": "local research only; public-use gate unresolved",
              "fixtures": summaries, "manifest": manifest}
    (LOCAL / "historical-validation.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
