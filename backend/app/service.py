"""Validate once at the application boundary and construct engine-owned UI/AI results."""
import hashlib
from pathlib import Path
from . import engine
from .config import MODEL_VERSION, KERNEL_VERSION
from .domain import OppositionProfile
from .schemas import (ErrorDetail, ExplanationPayload, MatchContext, SimulationRequest,
                      SimulationResult, ValidationRequest, ValidationResult)


class InvalidTactics(ValueError):
    pass


def validate_request(request: ValidationRequest) -> ValidationResult:
    if request.controlled_team_id not in {t.team_id for t in request.snapshot.teams}:
        return ValidationResult(valid=False, errors=(ErrorDetail(location=("controlled_team_id",),
            code="unknown_controlled_team", message="Controlled team must participate in the match"),))
    try:
        snapshot, _ = engine.numerical_inputs(request.snapshot, request.controlled_team_id, request.alternative)
    except ValueError as exc:
        return ValidationResult(valid=False, errors=(ErrorDetail(location=("alternative",), code="invalid_tactics", message=str(exc)),))
    from scripts.feasibility.simulation.sensitivity import evidence_warnings
    return ValidationResult(valid=True, warnings=tuple(evidence_warnings(snapshot)) + (
        ("Synthetic client-submitted context is not a server-verified provider snapshot." if request.snapshot.source_type == "synthetic"
         else "Server-owned provider checkpoint; source limitations and modelling assumptions apply."),
        "All probabilities are uncalibrated hypothetical outputs.",))


def adapter_hash() -> str:
    hasher = hashlib.sha256()
    for path in sorted(Path(__file__).parent.glob("*.py")):
        hasher.update(path.name.encode())
        hasher.update(path.read_bytes())
    return hasher.hexdigest()


def snapshot_hash(request: ValidationRequest) -> str:
    from scripts.feasibility.simulation.sensitivity import digest_plan
    return digest_plan(request.snapshot.model_dump(mode="json"))


def branch_with_scores(branch: dict, raw: dict) -> dict:
    score = list(raw["initial_score"])
    timeline = []
    for event in branch["representative_timeline"]:
        if event["goal"]:
            score[raw["team_order"].index(event["team_id"])] += 1
        timeline.append({**event, "event_type": "shot", "running_score": tuple(score)})
    return {**branch, "representative_timeline": timeline}


def run_simulation(request: SimulationRequest) -> SimulationResult:
    validation = validate_request(request)
    if not validation.valid:
        raise InvalidTactics(validation.errors[0].message)
    raw = engine.simulate(request.snapshot, request.controlled_team_id, request.alternative,
                          seed=request.seed, runs=request.runs)
    provider_backed = request.snapshot.source_type != "synthetic"
    if provider_backed:
        # The retained estimator's historical trace wording is synthetic-specific; correct labels only.
        for branch in ("baseline", "alternative"):
            for parameter in raw[branch]["parameters"]:
                parameter["provenance"] = tuple(s.replace("synthetic", "checkpoint") for s in parameter["provenance"])
    finding = engine.sensitivity_report(request.snapshot, request.controlled_team_id, request.alternative)
    from scripts.feasibility.simulation.sensitivity import explanation_payload
    bound_explanation = explanation_payload(raw, finding)
    opponent = next(t for t in request.snapshot.teams if t.team_id != request.controlled_team_id)
    context = MatchContext(controlled_team_id=request.controlled_team_id, opposition_team_id=opponent.team_id,
                           initial_score=raw["initial_score"], intervention_minute=raw["intervention_minute"],
                           horizon_minutes=raw["horizon_minutes"])
    before, after = raw["baseline_plan"], raw["alternative_plan"]
    changes = tuple({"field": k, "before": before[k], "after": after[k]} for k in before if before[k] != after[k])
    missing = tuple(raw["evidence_warnings"]) + request.snapshot.missing_data
    explanation = ExplanationPayload(model_version=MODEL_VERSION, snapshot_hash=snapshot_hash(request), context=context,
        tactical_attributes=tuple({"team_id": t.team_id, "status": t.profile.status,
                                   "defensive_width": t.profile.defensive_width, "counter_threat": t.profile.counter_threat}
                                  for t in request.snapshot.teams), tactical_changes=changes,
        computed_effects=bound_explanation["computed_effects"],
        baseline={k: raw["baseline"][k] for k in ("probabilities", "parameters")},
        alternative={k: raw["alternative"][k] for k in ("probabilities", "parameters")},
        sampled_delta_pp=raw["probability_delta_pp"], analytical_delta_pp=finding["nominal_delta_pp"],
        sensitivity=finding["outcomes"], missing_evidence=missing,
        assumptions=tuple(raw["assumptions"]) + tuple(finding["assumptions"]), limitations=raw["limitations"])
    return SimulationResult(synthetic=not provider_backed,
        source_type=request.snapshot.source_type,
        snapshot_authority="server-owned provider checkpoint" if provider_backed else "client-submitted synthetic; not provider-verified",
        snapshot_id=raw["snapshot_id"], snapshot_hash=snapshot_hash(request), seed=raw["seed"], runs=raw["runs"],
        context=context, team_order=raw["team_order"], baseline_plan=before, alternative_plan=after,
        opposition_policy=OppositionProfile(team_id=opponent.team_id, fixed_plan=opponent.original_plan,
                                            attributes=opponent.profile, provenance=opponent.provenance),
        baseline=branch_with_scores(raw["baseline"], raw), alternative=branch_with_scores(raw["alternative"], raw),
        probability_delta_pp=raw["probability_delta_pp"], paired_delta_mc_se_pp=raw["paired_delta_mc_se_pp"],
        rule_ledger=raw["rule_ledger"], analytical_baseline=raw["analytical_baseline"], analytical_alternative=raw["analytical_alternative"],
        sensitivity=finding, explanation=explanation,
        data_quality=("provider checkpoint; limitations apply" if provider_backed else
                      "synthetic insufficient evidence" if raw["evidence_warnings"] else "synthetic complete"),
        provenance=tuple(p.model_dump() for p in request.snapshot.provenance), missing_data=missing,
        assumptions=raw["assumptions"], limitations=raw["limitations"],
        metadata={"kernel_version": KERNEL_VERSION, "numerical_snapshot_hash": raw["snapshot_hash"],
                  **{k: raw[k] for k in ("config", "config_hash", "coefficients", "coefficient_hash", "implementation_hash", "rng", "python_version")},
                  "adapter_hash": adapter_hash()})
