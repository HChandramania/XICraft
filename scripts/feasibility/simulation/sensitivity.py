"""Deterministic engineering perturbations using the constant-rate analytical model."""

from dataclasses import asdict, replace
import math

from .baseline import estimate
from .candidate_rules import ALLOCATION_VERSION, CANDIDATE_VERSION, CandidateCoefficients
from .contracts import ModelConfig, Plan, Snapshot, digest, validate
from .poisson_reference import analytical
from .tactical_rules import apply

PERTURBATION_VERSION = "one-at-a-time-plus-joint-25pct-0d.1"
PERTURBATION_FRACTION = 0.25
ZERO_TOLERANCE_PP = 1e-9


def evidence_warnings(snapshot: Snapshot) -> list[str]:
    warnings = []
    for team in snapshot.teams:
        evidence = team.evidence
        if evidence.shots is None:
            warnings.append(f"{team.team_id}: shots unavailable; assumed prior can differ from a weak observed estimate")
        if evidence.quality_sum is None or not evidence.shots_with_quality:
            warnings.append(f"{team.team_id}: quality unavailable/zero coverage; assumed prior")
        elif evidence.shots_with_quality != evidence.shots:
            warnings.append(f"{team.team_id}: partial quality coverage; missingness not random is unmodelled")
    return warnings


def evaluate(snapshot: Snapshot, alternative: Plan, *, expected_snapshot_hash: str,
             config: ModelConfig = ModelConfig(), coefficients: CandidateCoefficients = CandidateCoefficients()) -> dict:
    if type(coefficients) is not CandidateCoefficients:
        raise ValueError("Candidate sensitivity requires the versioned candidate coefficients")
    validate(snapshot, alternative, config)
    if digest(snapshot) != expected_snapshot_hash:
        raise ValueError("Frozen snapshot changed; do not let clients remove evidence")
    baseline = estimate(snapshot, config)
    changed, ledger = apply(snapshot, alternative, baseline, config, coefficients)
    controlled = next(i for i, t in enumerate(snapshot.teams) if t.team_id == snapshot.controlled_team_id)
    reference = analytical(baseline, snapshot.score, controlled)
    alt = analytical(changed, snapshot.score, controlled)
    delta = {k: 100 * (alt[k] - reference[k]) for k in ("win", "draw", "loss")}
    return {"baseline": [asdict(p) for p in baseline], "alternative": [asdict(p) for p in changed],
            "baseline_wdl": {k: reference[k] for k in delta}, "alternative_wdl": {k: alt[k] for k in delta},
            "delta_pp": delta, "ledger": [asdict(effect) for effect in ledger],
            "evidence_warnings": evidence_warnings(snapshot)}


def classify(values: list[float], missing: bool) -> dict:
    low, high = min(values), max(values)
    crosses = low < -ZERO_TOLERANCE_PP and high > ZERO_TOLERANCE_PP
    signs = {0 if abs(v) <= ZERO_TOLERANCE_PP else (1 if v > 0 else -1) for v in values}
    stable = len(signs) == 1
    return {"range_pp": [low, high], "crosses_zero": crosses, "direction_stable": stable,
            "classification": "insufficient evidence" if missing else
                "directionally stable across tested assumptions" if stable else "sensitive to tested assumptions"}


def sensitivity(snapshot: Snapshot, alternative: Plan, *, expected_snapshot_hash: str,
                config: ModelConfig = ModelConfig(), coefficients: CandidateCoefficients = CandidateCoefficients()) -> dict:
    from .monte_carlo import implementation_hash
    if type(coefficients) is not CandidateCoefficients:
        raise ValueError("Candidate sensitivity requires the versioned candidate coefficients")
    values = asdict(coefficients)
    cases = [("nominal", coefficients)]
    for name, value in values.items():
        for factor in (1 - PERTURBATION_FRACTION, 1 + PERTURBATION_FRACTION):
            cases.append((f"{name}*{factor}", replace(coefficients, **{name: min(1, value * factor)})))
    for factor in (1 - PERTURBATION_FRACTION, 1 + PERTURBATION_FRACTION):
        cases.append((f"all*{factor}", CandidateCoefficients(**{k: min(1, v * factor) for k, v in values.items()})))
    results = []
    for label, case in cases:
        result = evaluate(snapshot, alternative, expected_snapshot_hash=expected_snapshot_hash, config=config, coefficients=case)
        results.append({"case": label, "coefficients": asdict(case), "delta_pp": result["delta_pp"]})
    warnings = evidence_warnings(snapshot)
    report = {"model_version": CANDIDATE_VERSION, "allocation_version": ALLOCATION_VERSION,
              "implementation_hash": implementation_hash(),
              "method_version": PERTURBATION_VERSION, "snapshot_hash": expected_snapshot_hash,
              "plan_hash": digest(alternative), "config_hash": digest(config), "coefficient_hash": digest(coefficients),
              "method": "analytical Poisson thinning, no Monte Carlo sampling error", "nominal_delta_pp": results[0]["delta_pp"],
              "tested_configurations": len(results), "outcomes": {k: classify([r["delta_pp"][k] for r in results], bool(warnings))
                  for k in ("win", "draw", "loss")}, "cases": results, "evidence_warnings": warnings,
              "assumptions": ("+/-25% one-at-a-time and joint coefficient perturbations are engineering assumptions, not confidence intervals.",
                              "No joint corner enumeration, allocation-weight or prior perturbation in this lightweight range.",
                              "Only valid for independent constant-rate shots and fixed per-shot quality; not calibrated predictive confidence.")}
    assert all(math.isfinite(v) for r in results for v in r["delta_pp"].values())
    return report


def explanation_payload(result: dict, finding: dict) -> dict:
    """Compact engine-owned references for a later adapter; not an LLM request or validator."""
    for key in ("model_version", "snapshot_hash", "config_hash", "coefficient_hash", "implementation_hash"):
        if result[key] != finding[key]:
            raise ValueError("Sensitivity does not belong to this result")
    if result["model_version"] != CANDIDATE_VERSION or finding["plan_hash"] != digest_plan(result["alternative_plan"]):
        raise ValueError("Plan/model mismatch")
    before, after = result["baseline_plan"], result["alternative_plan"]
    changes = {key: {"before": before[key], "after": after[key]} for key in before if before[key] != after[key]}
    return {"schema_version": "explanation-0d.1", "model_version": result["model_version"],
            "snapshot_hash": result["snapshot_hash"], "config_hash": result["config_hash"],
            "coefficient_hash": result["coefficient_hash"],
            "context": {k: result[k] for k in ("controlled_team_id", "initial_score", "intervention_minute", "horizon_minutes")},
            "tactical_changes": changes,
            "computed_effects": [{"evidence_id": f"effect-{i}", "team_id": row["team_id"], "rule_id": row["rule_id"],
                                  "variable": row["variable"], "contribution": row["contribution"],
                                  "interpretation": row["explanation"], "status": row["status"]}
                                 for i, row in enumerate(result["rule_ledger"])],
            "nominal_results": {branch: {"sampled_probabilities": result[branch]["probabilities"],
                "expected_remaining_goals": [p["expected_remaining_goals"] for p in result[branch]["parameters"]]}
                for branch in ("baseline", "alternative")},
            "sampled_delta_pp": result["probability_delta_pp"], "paired_delta_mc_se_pp": result["paired_delta_mc_se_pp"],
            "analytical_delta_pp": finding["nominal_delta_pp"],
            "sensitivity": {k: finding[k] for k in ("method_version", "tested_configurations", "outcomes")},
            "missing_evidence": finding["evidence_warnings"], "assumptions": result["assumptions"] + finding["assumptions"],
            "limits": result["limitations"],
            "authority": "All numbers are engine-owned. Interpretations are uncalibrated hypotheses. No coefficient edits, causal certainty or invented evidence."}


def digest_plan(plan: dict) -> str:
    # Same canonical representation as contracts.digest(dataclass), for serialized plan binding.
    import hashlib
    import json
    return hashlib.sha256(json.dumps(plan, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()).hexdigest()
