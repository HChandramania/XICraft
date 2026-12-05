"""API/result contracts; client data has synthetic, unverified authority only."""
from typing import Annotated, Literal
from pydantic import Field, StrictInt, model_validator
from .config import DEFAULT_RUNS, DEFAULT_SEED, MAX_RUNS, MODEL_VERSION
from .domain import (Assignment, Formation, FrozenModel, Instruction, MatchState, OppositionProfile,
                     Provenance, TacticalConfig, Tactics, TeamFeatures, Text, Unit)
from scripts.feasibility.simulation.candidate_rules import CandidateCoefficients
from scripts.feasibility.simulation.contracts import ModelConfig


class ValidationRequest(FrozenModel):
    snapshot: MatchState
    controlled_team_id: Text
    alternative: TacticalConfig
    model_version: Literal["xicraft-experimental-v1"] = MODEL_VERSION


class SimulationRequest(ValidationRequest):
    seed: Annotated[StrictInt, Field(ge=0, lt=2**64)] = DEFAULT_SEED
    runs: Annotated[StrictInt, Field(ge=1, le=MAX_RUNS)] = DEFAULT_RUNS


class ErrorDetail(FrozenModel):
    location: tuple[str | int, ...] = ()
    code: str
    message: str


class ErrorBody(FrozenModel):
    code: str
    message: str
    details: tuple[ErrorDetail, ...] = ()


class ErrorResponse(FrozenModel):
    error: ErrorBody


class ValidationResult(FrozenModel):
    valid: bool
    errors: tuple[ErrorDetail, ...] = ()
    warnings: tuple[str, ...] = ()


class Probabilities(FrozenModel):
    win: Unit
    draw: Unit
    loss: Unit

    @model_validator(mode="after")
    def normalized(self):
        if abs(self.win + self.draw + self.loss - 1) > 1e-10:
            raise ValueError("Outcome probabilities must sum to one")
        return self


class OutcomeValues(FrozenModel):
    win: float
    draw: float
    loss: float


class SamplingError(FrozenModel):
    win: float | None
    draw: float | None
    loss: float | None


class Parameters(FrozenModel):
    team_id: str
    shots_per_minute: Annotated[float, Field(ge=0, le=.5)]
    quality: Annotated[float, Field(ge=.005, le=.5)]
    horizon: Annotated[float, Field(ge=0, le=90)]
    provenance: tuple[str, ...]
    expected_remaining_shots: float
    expected_remaining_goals: float
    sample_mean_remaining_shots: float
    sample_mean_remaining_goals: float
    expected_final_goals: float


class TimelineEvent(FrozenModel):
    minute: Annotated[float, Field(ge=0, le=90)]
    team_id: str
    event_type: Literal["shot"] = "shot"
    goal: bool
    quality: Unit
    running_score: tuple[int, int]


class BranchResult(FrozenModel):
    probabilities: Probabilities
    probability_mc_se: SamplingError
    parameters: tuple[Parameters, Parameters]
    final_score_distribution: dict[str, Unit]
    representative_run_index: Literal[0]
    representative_timeline: tuple[TimelineEvent, ...]
    representative_final_score: tuple[int, int]


class LedgerEntry(FrozenModel):
    rule_id: Literal["C01", "C02", "C03", "C04", "C05", "BOUND", "PARAMETER_BOUND"]
    team_id: str
    variable: Literal["log_rate", "logit_quality", "shots_per_minute", "quality_probability"]
    baseline_term: float
    alternative_term: float
    contribution: float
    triggering_conditions: str
    explanation: str
    status: str


class SensitivityOutcome(FrozenModel):
    range_pp: tuple[float, float]
    crosses_zero: bool
    direction_stable: bool
    classification: str


class SensitivityOutcomes(FrozenModel):
    win: SensitivityOutcome
    draw: SensitivityOutcome
    loss: SensitivityOutcome


class SensitivityCase(FrozenModel):
    case: str
    coefficients: CandidateCoefficients
    delta_pp: OutcomeValues


class SensitivityResult(FrozenModel):
    model_version: str
    allocation_version: str
    implementation_hash: str
    method_version: str
    snapshot_hash: str
    plan_hash: str
    config_hash: str
    coefficient_hash: str
    method: str
    nominal_delta_pp: OutcomeValues
    tested_configurations: Literal[27]
    outcomes: SensitivityOutcomes
    cases: tuple[SensitivityCase, ...]
    evidence_warnings: tuple[str, ...]
    assumptions: tuple[str, ...]


class AnalyticalResult(Probabilities):
    truncated_tail_bound: float
    final_score_distribution: dict[str, Unit]


class EffectReference(FrozenModel):
    evidence_id: str
    team_id: str
    rule_id: str
    variable: str
    contribution: float
    interpretation: str
    status: str


class MatchContext(FrozenModel):
    controlled_team_id: str
    opposition_team_id: str
    initial_score: tuple[int, int]
    intervention_minute: float
    horizon_minutes: float


class FormationChange(FrozenModel):
    field: Literal["formation"]
    before: Formation
    after: Formation


class AssignmentChange(FrozenModel):
    field: Literal["assignments"]
    before: tuple[Assignment, ...]
    after: tuple[Assignment, ...]


class TacticsChange(FrozenModel):
    field: Literal["tactics"]
    before: Tactics
    after: Tactics


class InstructionChange(FrozenModel):
    field: Literal["instructions"]
    before: tuple[Instruction, ...]
    after: tuple[Instruction, ...]


TacticalChange = Annotated[FormationChange | AssignmentChange | TacticsChange | InstructionChange, Field(discriminator="field")]


class TacticalAttributes(TeamFeatures):
    team_id: str


class ExplanationOutcomes(FrozenModel):
    probabilities: Probabilities
    parameters: tuple[Parameters, Parameters]


class ExplanationPayload(FrozenModel):
    schema_version: Literal["explanation-v1"] = "explanation-v1"
    model_version: str
    snapshot_hash: str
    context: MatchContext
    tactical_attributes: tuple[TacticalAttributes, TacticalAttributes]
    tactical_changes: tuple[TacticalChange, ...]
    computed_effects: tuple[EffectReference, ...]
    baseline: ExplanationOutcomes
    alternative: ExplanationOutcomes
    sampled_delta_pp: OutcomeValues
    analytical_delta_pp: OutcomeValues
    sensitivity: SensitivityOutcomes
    missing_evidence: tuple[str, ...]
    assumptions: tuple[str, ...]
    limitations: tuple[str, ...]
    authority: str = "All numbers are engine-owned uncalibrated hypothetical outputs. No invented evidence or causal certainty."


class SimulationMetadata(FrozenModel):
    kernel_version: str
    numerical_snapshot_hash: str
    config: ModelConfig
    config_hash: str
    coefficients: CandidateCoefficients
    coefficient_hash: str
    implementation_hash: str
    adapter_hash: str
    rng: str
    python_version: str
    regulation_policy: Literal["90 minutes; stoppage time omitted"] = "90 minutes; stoppage time omitted"


class SimulationResult(FrozenModel):
    schema_version: Literal["simulation-result-v1"] = "simulation-result-v1"
    model_version: Literal["xicraft-experimental-v1"] = MODEL_VERSION
    snapshot_id: str
    snapshot_hash: str
    synthetic: bool = True
    snapshot_authority: Literal["client-submitted synthetic; not provider-verified", "server-owned provider checkpoint"] = "client-submitted synthetic; not provider-verified"
    source_type: Literal["synthetic", "live", "historical"] = "synthetic"
    seed: int
    runs: int
    context: MatchContext
    team_order: tuple[str, str]
    baseline_plan: TacticalConfig
    alternative_plan: TacticalConfig
    opposition_policy: OppositionProfile
    baseline: BranchResult
    alternative: BranchResult
    probability_delta_pp: OutcomeValues
    paired_delta_mc_se_pp: SamplingError
    rule_ledger: tuple[LedgerEntry, ...]
    analytical_baseline: AnalyticalResult
    analytical_alternative: AnalyticalResult
    sensitivity: SensitivityResult
    explanation: ExplanationPayload
    data_quality: Literal["synthetic complete", "synthetic insufficient evidence", "provider checkpoint; limitations apply"]
    provenance: tuple[Provenance, ...]
    missing_data: tuple[str, ...]
    assumptions: tuple[str, ...]
    limitations: tuple[str, ...]
    metadata: SimulationMetadata


class SnapshotSimulationRequest(FrozenModel):
    snapshot_id: Text
    controlled_team_id: Text
    alternative: TacticalConfig
    seed: Annotated[StrictInt, Field(ge=0, lt=2**64)] = DEFAULT_SEED
    runs: Annotated[StrictInt, Field(ge=1, le=MAX_RUNS)] = DEFAULT_RUNS


from .domain import ProviderMatchState


class TrustedSimulationRequest(SimulationRequest):
    # Internal only. Never accepted from public JSON.
    snapshot: ProviderMatchState
