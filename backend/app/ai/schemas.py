"""Strict, shallow analysis contracts; provider output can select evidence only."""
from datetime import datetime
from typing import Annotated, Literal
from pydantic import Field
from ..domain import FrozenModel, Text, Provenance
from ..schemas import ErrorResponse

AnalysisType = Literal["diagnosis", "explanation"]
SectionName = Literal["situation", "observations", "problems", "considerations", "risks", "missing",
                      "assumptions", "overall", "changes", "attacking", "defensive", "trade_offs",
                      "sensitivity", "experiments", "limitations"]
EvidenceID = Annotated[str, Field(pattern=r"^E[0-9]{3}$")]


class DiagnoseRequest(FrozenModel):
    snapshot_id: Text
    controlled_team_id: Text


class ExplainRequest(FrozenModel):
    simulation_id: Text


class SelectionSection(FrozenModel):
    section: SectionName
    evidence_ids: tuple[EvidenceID, ...] = Field(min_length=1, max_length=5)


class AnalysisSelection(FrozenModel):
    sections: tuple[SelectionSection, ...] = Field(min_length=7, max_length=10)


class EvidenceReference(FrozenModel):
    evidence_id: EvidenceID
    category: Literal["synthetic", "observed", "derived", "assumed", "simulated", "unknown"]
    team: Literal["controlled", "opposition", "both", "none"]
    text: Annotated[str, Field(min_length=1, max_length=1000)]
    source_fields: tuple[Text, ...] = Field(min_length=1, max_length=8)
    provenance: tuple[Provenance, ...] = Field(default=(), max_length=64)


class AnalysisSection(FrozenModel):
    section: SectionName
    items: tuple[EvidenceReference, ...] = Field(min_length=1, max_length=5)


class AIResponseMetadata(FrozenModel):
    analysis_type: AnalysisType
    response_source: Literal["groq", "deterministic"]
    model_identifier: str | None
    prompt_version: str
    snapshot_id: str
    controlled_team_id: str
    simulation_id: str | None
    evidence_hash: str
    generated_at_utc: datetime
    fallback_used: bool
    fallback_reason: str | None
    cached: bool = False
    limitations: tuple[str, ...]
    timings_ms: dict[str, float]


class TacticalDiagnosis(FrozenModel):
    headline: Annotated[str, Field(min_length=1, max_length=120)]
    sections: tuple[AnalysisSection, ...] = Field(min_length=7, max_length=10)
    metadata: AIResponseMetadata


class SimulationExplanation(TacticalDiagnosis):
    """Same panel structure; explanation-specific sections validated by the service."""


class AIServiceStatus(FrozenModel):
    availability: Literal["disabled", "missing_credentials", "free_tier_unconfirmed", "configured"]
    credentials_configured: bool
    supported_capabilities: tuple[str, ...] = ("diagnosis", "explanation")
    fallback_available: bool = True
    restrictions: tuple[str, ...] = (
        "Provider-backed and arbitrary client-authored contexts use deterministic summaries only.",
        "External AI is eligible only for exact server-authored fictional demo snapshots.",
        "Configured does not establish provider health, quota or tactical quality.",
        "Read-only advisory analysis; all tactical editing remains manual.",)


# Reuse the application's sanitized error envelope rather than a competing format.
AIErrorResponse = ErrorResponse
