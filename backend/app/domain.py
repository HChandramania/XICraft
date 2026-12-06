"""Recursively frozen JSON contracts and conversion to the shared numerical kernel."""
from __future__ import annotations

from datetime import datetime
from typing import Annotated, Literal, Self
from pydantic import BaseModel, ConfigDict, Field, StrictFloat, StrictInt, model_validator

from scripts.feasibility.simulation import contracts as kernel

Text = Annotated[str, Field(min_length=1, max_length=160)]
Note = Annotated[str, Field(min_length=1, max_length=1000)]
Number = StrictFloat | StrictInt
Unit = Annotated[Number, Field(ge=0, le=1)]
Role = Literal["GK", "CB", "FB", "WB", "DM", "CM", "AM", "W", "ST"]
Formation = Literal["4-3-3", "4-2-3-1", "4-4-2", "3-4-3", "3-5-2", "3-4-2-1"]
Action = Literal["hold_position", "support_attack", "get_forward", "stay_wide", "move_inside"]
Score = Annotated[StrictInt, Field(ge=0, le=30)]


class FrozenModel(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", validate_default=True, allow_inf_nan=False)


class Provenance(FrozenModel):
    field: Text
    category: Literal["synthetic", "observed", "assumed", "derived", "unknown"]
    source_ref: Text
    evidence_ids: tuple[Text, ...] = Field(default=(), max_length=32)
    method: Note | None = None


class PlayerState(FrozenModel):
    player_id: Text
    display_name: Text
    position: Role
    eligible_positions: tuple[Role, ...] = Field(min_length=1, max_length=9)
    provenance: tuple[Provenance, ...] = Field(min_length=1, max_length=16)
    # Ability ratings are deliberately absent: this kernel has no verified player model.

    @model_validator(mode="after")
    def eligibility(self) -> Self:
        if self.position not in self.eligible_positions or len(set(self.eligible_positions)) != len(self.eligible_positions):
            raise ValueError("Player position must be eligible; eligibility cannot contain duplicates")
        return self


class Assignment(FrozenModel):
    slot: Annotated[StrictInt, Field(ge=0, le=10)]
    player_id: Text


class Instruction(FrozenModel):
    player_id: Text
    action: Action


class Tactics(FrozenModel):
    mentality: Unit = .5
    pressing: Unit = .5
    line: Unit = .5
    width: Unit = .5
    tempo: Unit = .5
    directness: Unit = .5


class TacticalConfig(FrozenModel):
    formation: Formation
    assignments: tuple[Assignment, ...] = Field(min_length=11, max_length=11)
    tactics: Tactics = Tactics()
    instructions: tuple[Instruction, ...] = Field(default=(), max_length=11)

    @model_validator(mode="after")
    def unique_assignments(self) -> Self:
        if {a.slot for a in self.assignments} != set(range(11)):
            raise ValueError("Exactly eleven distinct formation slots required")
        if len({a.player_id for a in self.assignments}) != 11:
            raise ValueError("Each player must be assigned exactly once")
        if len({i.player_id for i in self.instructions}) != len(self.instructions):
            raise ValueError("Only one instruction per player is supported")
        return self

    def to_kernel(self) -> kernel.Plan:
        return kernel.Plan(self.formation, tuple(kernel.Assignment(a.slot, a.player_id) for a in self.assignments),
                           kernel.Tactics(**self.tactics.model_dump()),
                           tuple(kernel.Instruction(i.player_id, i.action) for i in self.instructions))


class CheckpointStatistics(FrozenModel):
    shots: Annotated[StrictInt, Field(ge=0, le=200)] | None = None
    quality_sum: Annotated[Number, Field(ge=0, le=200)] | None = None
    shots_with_quality: Annotated[StrictInt, Field(ge=0, le=200)] | None = None
    category: Literal["synthetic", "checkpoint"] = "synthetic"

    @model_validator(mode="after")
    def coverage(self) -> Self:
        if self.quality_sum is None:
            if self.shots_with_quality is not None:
                raise ValueError("Quality coverage requires quality values")
        elif (self.shots is None or self.shots_with_quality is None
              or self.shots_with_quality > self.shots or self.quality_sum > self.shots_with_quality):
            raise ValueError("Quality sum and coverage must reconcile to checkpoint shots")
        return self


class TeamFeatures(FrozenModel):
    defensive_width: Unit = .5
    counter_threat: Unit = .5
    status: Literal["assumed", "synthetic"] = "assumed"


class TeamState(FrozenModel):
    team_id: Text
    display_name: Text
    score: Score
    players: tuple[PlayerState, ...] = Field(min_length=11, max_length=11)
    original_plan: TacticalConfig
    starting_formation: Formation | None = None
    current_formation: Formation | None = None
    current_formation_status: Literal["assumed", "unknown"] = "unknown"
    evidence: CheckpointStatistics = CheckpointStatistics()
    profile: TeamFeatures = TeamFeatures()
    provenance: tuple[Provenance, ...] = Field(min_length=1, max_length=32)

    @model_validator(mode="after")
    def valid_team(self) -> Self:
        if (self.current_formation is None) != (self.current_formation_status == "unknown"):
            raise ValueError("Current formation requires an explicit assumption label")
        kernel.validate_plan(self.to_kernel(), self.original_plan.to_kernel())
        return self

    def to_kernel(self) -> kernel.Team:
        return kernel.Team(self.team_id, tuple(kernel.Player(p.player_id, p.eligible_positions) for p in self.players),
                           self.original_plan.to_kernel(), kernel.Evidence(**self.evidence.model_dump()),
                           kernel.Profile(self.profile.defensive_width, self.profile.counter_threat))


class MatchState(FrozenModel):
    snapshot_id: Text
    schema_version: Literal["matchstate-v1"] = "matchstate-v1"
    source_type: Literal["synthetic"] = "synthetic"
    source_provider: Literal["xicraft-synthetic"] = "xicraft-synthetic"
    provider_match_id: None = None
    competition: Text
    match_status: Literal["in_play", "halftime"]
    period: Literal["1H", "HT", "2H"]
    minute: Annotated[Number, Field(ge=0, le=90)]
    remaining_minutes: Annotated[Number, Field(ge=0, le=90)]
    score: tuple[Score, Score]
    teams: tuple[TeamState, TeamState]
    source_updated_at_utc: datetime | None = None
    retrieved_at_utc: datetime | None = None
    provenance: tuple[Provenance, ...] = Field(min_length=1, max_length=64)
    missing_data: tuple[Note, ...] = Field(default=(), max_length=32)
    assumptions: tuple[Note, ...] = Field(min_length=1, max_length=32)

    @model_validator(mode="after")
    def valid_snapshot(self) -> Self:
        if self.match_status != ("halftime" if self.period == "HT" else "in_play"):
            raise ValueError("Match status and period disagree")
        if self.score != tuple(t.score for t in self.teams):
            raise ValueError("Team scores must equal the checkpoint scoreline")
        for timestamp in (self.source_updated_at_utc, self.retrieved_at_utc):
            if timestamp is not None and timestamp.utcoffset() is None:
                raise ValueError("Timestamps must include timezone information")
        if self.source_type == "synthetic" and (any(p.category == "observed" for p in self.provenance)
                or any(t.evidence.category != "synthetic" or any(p.category == "observed" for p in t.provenance)
                       or any(p.category == "observed" for player in t.players for p in player.provenance) for t in self.teams)):
            raise ValueError("Synthetic context cannot claim observed provider provenance")
        # Numerical validation is shared by synthetic and trusted provider contexts.
        kernel.validate(self.to_kernel(self.teams[0].team_id), self.teams[0].original_plan.to_kernel())
        return self

    def to_kernel(self, controlled_team_id: str) -> kernel.Snapshot:
        return kernel.Snapshot(self.snapshot_id, controlled_team_id, tuple(t.to_kernel() for t in self.teams),
                               self.score, self.period, self.minute, self.remaining_minutes,
                               provenance=tuple(p.source_ref for p in self.provenance), assumptions=self.assumptions)


class OppositionProfile(FrozenModel):
    team_id: Text
    fixed_plan: TacticalConfig
    attributes: TeamFeatures
    provenance: tuple[Provenance, ...]


class ProviderMatchState(MatchState):
    """Constructed only by server normalization/local bundle loader; never client context."""
    source_type: Literal["live", "historical"]
    source_provider: Literal["pitchapi"] = "pitchapi"
    provider_match_id: Text
