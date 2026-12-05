"""Independently authored fictional scenarios. Every quantity is synthetic or assumed."""

from dataclasses import replace
from .contracts import Assignment, Evidence, FORMATIONS, OUTFIELD, Plan, Player, Profile, Snapshot, Tactics, Team


def plan_for(team: Team, formation: str = "4-3-3", tactics: Tactics | None = None) -> Plan:
    return Plan(formation, tuple(Assignment(i, p.player_id) for i, p in enumerate(team.players)),
                tactics or team.original_plan.tactics)


def fictional_team(team_id: str, evidence: Evidence = Evidence(6, 0.6, 6),
                   tactics: Tactics = Tactics(), profile: Profile = Profile()) -> Team:
    # Broad outfield eligibility is a stated synthetic experimental assumption, not player ratings.
    players = tuple(Player(f"{team_id}-fictional-{i:02d}", ("GK",) if i == 0 else OUTFIELD) for i in range(11))
    plan = Plan("4-3-3", tuple(Assignment(i, p.player_id) for i, p in enumerate(players)), tactics)
    return Team(team_id, players, plan, evidence, profile)


def fixtures() -> dict[str, Snapshot]:
    a, b = fictional_team("Aster"), fictional_team("Birch")
    base = Snapshot("S01-synthetic", a.team_id, (a, b), (0, 0), "HT", 45, 45)
    compact = replace(b, profile=Profile(0.1, 0.3),
                      original_plan=replace(b.original_plan, tactics=Tactics(0.3, 0.3, 0.2, 0.3, 0.3, 0.2)))
    aggressive = replace(b, profile=Profile(0.7, 0.8),
                         original_plan=replace(b.original_plan, tactics=Tactics(0.9, 0.9, 0.9, 0.7, 0.8, 0.6)))
    direct = replace(b, profile=Profile(0.4, 1.0),
                     original_plan=replace(b.original_plan, tactics=Tactics(0.5, 0.3, 0.3, 0.5, 0.8, 0.95)))
    missing = tuple(replace(t, evidence=Evidence()) for t in base.teams)
    return {
        "S01": base,
        "S02": replace(base, snapshot_id="S02-synthetic", teams=(a, compact), score=(0, 1)),
        "S03": replace(base, snapshot_id="S03-synthetic", teams=(replace(a, evidence=Evidence(8, 0.8, 8)), aggressive),
                       score=(1, 0), period="2H", minute=60, remaining_minutes=30),
        "S04": replace(base, snapshot_id="S04-synthetic", teams=(a, direct)),
        "S05": replace(base, snapshot_id="S05-synthetic", teams=tuple(replace(t, evidence=Evidence(10, 1.0, 10)) for t in (a, b)),
                       period="2H", minute=80, remaining_minutes=10),
        "S06": replace(base, snapshot_id="S06-synthetic", teams=missing),
    }
