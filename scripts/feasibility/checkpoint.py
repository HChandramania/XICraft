"""Synthetic, provider-neutral player/cutoff experiment; not production code."""

from __future__ import annotations

from dataclasses import dataclass
import hashlib
import json
from typing import Mapping, Sequence


@dataclass(frozen=True, order=True)
class Boundary:
    period: int
    elapsed_ms: int
    sequence: int

    def __post_init__(self) -> None:
        if any(type(value) is not int or value < 0 for value in
               (self.period, self.elapsed_ms, self.sequence)) or self.period not in (1, 2):
            raise ValueError("Unsupported or invalid checkpoint clock")


@dataclass(frozen=True)
class Incident:
    event_id: str
    boundary: Boundary
    kind: str
    team_id: str
    player_out: str | None = None
    player_in: str | None = None


@dataclass(frozen=True)
class PlayerState:
    on_pitch: tuple[tuple[str, tuple[str, ...]], ...]
    substituted_out: tuple[str, ...]
    dismissed: tuple[str, ...]
    applied_event_ids: tuple[str, ...]

    @property
    def eligible_11v11(self) -> bool:
        return all(len(players) == 11 for _, players in self.on_pitch)


def reconstruct(starters: Mapping[str, Sequence[str]], incidents: Sequence[Incident],
                checkpoint: Boundary) -> PlayerState:
    """Reject ambiguity rather than infer player identities/order or restore a red card."""
    if len(starters) != 2:
        raise ValueError("Exactly two teams required")
    all_starters = [player for players in starters.values() for player in players]
    if any(len(players) != 11 for players in starters.values()):
        raise ValueError("Confirmed starting XIs required")
    if any(not isinstance(p, str) or not p for p in all_starters):
        raise ValueError("Missing player identifier")
    if any(not isinstance(t, str) or not t for t in starters):
        raise ValueError("Missing team identifier")
    if len(set(all_starters)) != 22:
        raise ValueError("Duplicate player identity")
    active = {team: set(players) for team, players in starters.items()}
    owner = {player: team for team, players in starters.items() for player in players}
    seen: dict[str, Incident] = {}
    ordering: set[Boundary] = set()
    removed: set[str] = set()
    dismissed: set[str] = set()
    for event in incidents:
        if event.boundary > checkpoint:
            continue
        if not event.event_id or event.team_id not in active:
            raise ValueError("Missing event ID or invalid team")
        if event.event_id in seen:
            if event != seen[event.event_id]:
                raise ValueError("Conflicting duplicate event")
            continue
        if event.boundary in ordering:
            raise ValueError("Ambiguous incident ordering")
        ordering.add(event.boundary)
        seen[event.event_id] = event
    applied: list[str] = []
    for event in sorted(seen.values(), key=lambda e: e.boundary):
        players = active[event.team_id]
        if not event.player_out or event.player_out not in players:
            raise ValueError("Missing or inactive outgoing/dismissed player")
        if event.kind == "substitution":
            incoming = event.player_in
            if (not incoming or incoming == event.player_out or incoming in owner
                    or incoming in removed or incoming in dismissed):
                raise ValueError("Invalid substitution or re-entry")
            owner[incoming] = event.team_id
            players.remove(event.player_out)
            removed.add(event.player_out)
            players.add(incoming)
        elif event.kind == "dismissal":
            if event.player_in is not None:
                raise ValueError("Dismissal cannot introduce a player")
            players.remove(event.player_out)
            dismissed.add(event.player_out)
        else:
            raise ValueError("Unsupported incident kind")
        if not 7 <= len(players) <= 11:
            raise ValueError("Impossible/unsupported player count")
        applied.append(event.event_id)
    return PlayerState(tuple((team, tuple(sorted(players))) for team, players in sorted(active.items())),
                       tuple(sorted(removed)), tuple(sorted(dismissed)), tuple(applied))


def prefix_projection(events: Sequence[dict], cutoff: Boundary) -> tuple[str, str]:
    """Allowlist synthetic evidence. Full metadata/raw response hashes stay outside snapshot."""
    projected = []
    for event in events:
        boundary = Boundary(event["period"], event["elapsed_ms"], event["sequence"])
        if boundary <= cutoff:
            projected.append({k: event[k] for k in
                              ("id", "period", "elapsed_ms", "sequence", "kind", "team_id")})
    projected.sort(key=lambda e: (e["period"], e["elapsed_ms"], e["sequence"]))
    canonical = json.dumps(projected, sort_keys=True, separators=(",", ":"))
    return canonical, hashlib.sha256(canonical.encode()).hexdigest()
