"""Three transparent estimator candidates; parameters are uncalibrated hypotheses."""

from dataclasses import dataclass
from .contracts import ModelConfig, Snapshot


@dataclass(frozen=True, slots=True)
class Parameters:
    team_id: str
    shots_per_minute: float
    quality: float
    horizon: float
    provenance: tuple[str, ...] = ()

    @property
    def expected_shots(self) -> float:
        return self.shots_per_minute * self.horizon

    @property
    def expected_goals(self) -> float:
        return self.expected_shots * self.quality


def estimate(snapshot: Snapshot, config: ModelConfig = ModelConfig(), method: str = "shrinkage") -> tuple[Parameters, ...]:
    if method not in ("prior", "extrapolation", "shrinkage"):
        raise ValueError("Unknown baseline estimator")
    results = []
    for team in snapshot.teams:
        prior = team.prior or config.default_prior
        evidence = team.evidence
        trace = [f"{method}; prior assumed, not calibrated"]
        if method == "prior" or evidence.shots is None or snapshot.minute == 0:
            rate = prior.shots_per_minute
            trace.append("shot statistics unavailable: assumed prior" if evidence.shots is None else "prior-only rate")
        elif method == "extrapolation":
            rate = evidence.shots / snapshot.minute
            trace.append("synthetic shots / nominal elapsed regulation minutes")
        else:
            rate = (evidence.shots + config.pseudo_minutes * prior.shots_per_minute) / (snapshot.minute + config.pseudo_minutes)
            trace.append("synthetic shot count (zero retained) with assumed pseudo-exposure")
        if method == "prior" or evidence.quality_sum is None or not evidence.shots_with_quality:
            quality = prior.quality
            trace.append("quality evidence absent/zero coverage: assumed prior")
        elif method == "extrapolation":
            quality = evidence.quality_sum / evidence.shots_with_quality
        else:
            quality = (evidence.quality_sum + config.pseudo_shots * prior.quality) / (evidence.shots_with_quality + config.pseudo_shots)
        capped_rate = min(config.max_rate, max(0.0, rate))
        capped_quality = min(config.max_quality, max(config.min_quality, quality))
        if capped_rate != rate or capped_quality != quality:
            trace.append("parameter safety bound active")
        results.append(Parameters(team.team_id, capped_rate, capped_quality, snapshot.remaining_minutes, tuple(trace)))
    return tuple(results)
