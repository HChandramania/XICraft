"""Fictional fixtures adapted without changing their numerical input values."""
from dataclasses import asdict
from scripts.feasibility.simulation.synthetic_fixtures import fixtures
from scripts.feasibility.simulation.contracts import FORMATIONS
from .domain import (CheckpointStatistics, FrozenModel, MatchState, PlayerState, Provenance,
                     TacticalConfig, TeamFeatures, TeamState)


class ScenarioSummary(FrozenModel):
    scenario_id: str
    title: str
    synthetic: bool = True
    minute: float
    score: tuple[int, int]


class DemoScenario(FrozenModel):
    scenario_id: str
    title: str
    synthetic: bool = True
    snapshot: MatchState
    suggested_controlled_team_id: str
    suggested_alternative: TacticalConfig


TITLES = {"S02": "Trailing at halftime against a compact block",
          "S04": "Minute 65 against a direct counterattacking opponent"}


def scenario(scenario_id: str) -> DemoScenario:
    if scenario_id not in TITLES:
        raise KeyError(scenario_id)
    from dataclasses import replace
    raw = fixtures()[scenario_id]
    if scenario_id == "S04":
        raw = replace(raw, snapshot_id="S04-late", period="2H", minute=65, remaining_minutes=25)
    provenance = (Provenance(field="*", category="synthetic", source_ref="independently authored fictional fixture",
                             method="All child fields synthetic; role eligibility is a broad development assumption."),)
    teams = tuple(TeamState(team_id=t.team_id, display_name="Aster FC" if i == 0 else "Birch United", score=raw.score[i],
        players=tuple(PlayerState(player_id=p.player_id, display_name=f"{'Aster' if i == 0 else 'Birch'} Player {j + 1}",
                                  position=FORMATIONS[t.original_plan.formation][j], eligible_positions=p.eligible_positions,
                                  provenance=provenance) for j, p in enumerate(t.players)),
        original_plan=TacticalConfig.model_validate(asdict(t.original_plan)), starting_formation=t.original_plan.formation,
        current_formation=None, current_formation_status="unknown", evidence=CheckpointStatistics(**asdict(t.evidence)),
        profile=TeamFeatures(**asdict(t.profile)), provenance=provenance) for i, t in enumerate(raw.teams))
    snapshot = MatchState(snapshot_id=raw.snapshot_id, competition="Fictional Development League", match_status="halftime" if raw.period == "HT" else "in_play",
                          period=raw.period, minute=raw.minute, remaining_minutes=raw.remaining_minutes, score=raw.score,
                          teams=teams, provenance=tuple(Provenance(field="*", category="synthetic", source_ref=s) for s in raw.provenance),
                          missing_data=("Verified current formations and provider freshness unavailable.",), assumptions=raw.assumptions)
    original = raw.teams[0].original_plan
    alt = replace(original, tactics=replace(original.tactics, **({"width": 1} if scenario_id == "S02" else {"line": 1, "pressing": 1})))
    return DemoScenario(scenario_id=scenario_id, title=TITLES[scenario_id], snapshot=snapshot,
                        suggested_controlled_team_id=raw.controlled_team_id,
                        suggested_alternative=TacticalConfig.model_validate(asdict(alt)))


def summaries() -> tuple[ScenarioSummary, ...]:
    return tuple(ScenarioSummary(scenario_id=key, title=TITLES[key], minute=(s := scenario(key)).snapshot.minute,
                                 score=s.snapshot.score) for key in TITLES)
