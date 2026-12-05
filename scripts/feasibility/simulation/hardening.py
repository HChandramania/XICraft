"""Reproduce 0C evidence, audit the 0D candidate and benchmark without replacing old artifacts."""

from contextlib import redirect_stdout
from dataclasses import asdict, replace
from io import StringIO
from itertools import product
import json
import math
from pathlib import Path
import statistics
import time

from . import benchmark as legacy_benchmark
from . import experiments as legacy
from .baseline import estimate
from .candidate_rules import CANDIDATE_VERSION, CandidateCoefficients, allocation
from .contracts import FORMATIONS, Evidence, ModelConfig, Profile, Tactics, digest
from .monte_carlo import compare
from .sensitivity import evaluate, explanation_payload, sensitivity
from .synthetic_fixtures import fixtures, plan_for

OUTPUT = Path(__file__).resolve().parents[3] / "docs" / "feasibility" / "results"
TEMP = Path(__file__).resolve().parents[3] / "tmp" / "phase0d" / "rerun"


def candidate(s, plan, **kwargs):
    return evaluate(s, plan, expected_snapshot_hash=digest(s), **kwargs)


def sample(s, plan, runs=2000):
    return compare(s, plan, runs=runs, coefficients=CandidateCoefficients(), expected_snapshot_hash=digest(s))


def sensitivity_summary(s, plan):
    finding = sensitivity(s, plan, expected_snapshot_hash=digest(s))
    return {key: value for key, value in finding.items() if key != "cases"}


def controlled_profiles():
    """All contexts keep IDs, priors, checkpoint, user tactics and instruction-free plans constant."""
    s = fixtures()["S01"]
    profiles = {
        "neutral": (Profile(.5, .5), Tactics()),
        "compact_short": (Profile(.1, .3), Tactics(.3, .3, .2, .3, .3, .2)),
        "wide_low_block": (Profile(.9, .3), Tactics(.3, .3, .1, .9, .3, .2)),
        "high_line_short": (Profile(.5, .8), Tactics(.8, .9, .9, .5, .8, .1)),
        "direct_counter": (Profile(.4, 1), Tactics(.5, .3, .3, .5, .8, .95)),
        "wide_direct_high": (Profile(.9, 1), Tactics(.9, .7, .9, .9, .9, .95)),
    }
    result = {}
    for label, (profile, tactics) in profiles.items():
        rival = replace(s.teams[1], profile=profile, original_plan=replace(s.teams[1].original_plan, tactics=tactics))
        result[label] = replace(s, snapshot_id=f"controlled-{label}-synthetic", teams=(s.teams[0], rival))
    return result


def formation_table(s):
    return {f: {"legacy": legacy.evaluate(s, plan_for(s.teams[0], f)),
                "candidate": candidate(s, plan_for(s.teams[0], f)),
                "allocation": asdict(allocation(plan_for(s.teams[0], f)))} for f in FORMATIONS}


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    TEMP.mkdir(parents=True, exist_ok=True)
    original_artifacts = {p.name: p.read_bytes() for p in OUTPUT.glob("phase0c-*.json")}
    # Execute the unchanged experiment and benchmark runners, redirecting only their output directory.
    with redirect_stdout(StringIO()):
        old = legacy.OUTPUT
        legacy.OUTPUT = TEMP
        try:
            legacy.main()
        finally:
            legacy.OUTPUT = old
        old = legacy_benchmark.OUTPUT
        legacy_benchmark.OUTPUT = TEMP
        try:
            legacy_benchmark.main()
        finally:
            legacy_benchmark.OUTPUT = old
    legacy_results = json.loads((TEMP / "phase0c-experiments.json").read_text())
    legacy_times = json.loads((TEMP / "phase0c-benchmarks.json").read_text())
    snapshots = fixtures()
    context = controlled_profiles()
    late_contexts = {
        "late_leading_counter": replace(snapshots["S04"], snapshot_id="late-leading-counter-synthetic",
            score=(1, 0), minute=80, remaining_minutes=10, period="2H"),
        "late_trailing_counter": replace(snapshots["S04"], snapshot_id="late-trailing-counter-synthetic",
            score=(0, 1), minute=80, remaining_minutes=10, period="2H"),
    }
    before_after = {key: formation_table(s) for key, s in snapshots.items()}
    controlled = {key: formation_table(s) for key, s in context.items()}
    catalog = [(f, Tactics(*bits), False) for f in FORMATIONS for bits in product((0., 1.), repeat=6)]
    catalog += [(f, Tactics(), False) for f in FORMATIONS]
    catalog += [(f, Tactics(*([1.] * 6)), True) for f in FORMATIONS]
    rankings = {}
    all_finite = True
    for key, s in {**snapshots, **context, **late_contexts}.items():
        rows = []
        for formation, tactics, instructions in catalog:
            plan = plan_for(s.teams[0], formation, tactics)
            if instructions:
                plan = replace(plan, instructions=legacy.attacking_instructions(plan))
            r = candidate(s, plan)
            all_finite &= all(math.isfinite(p["shots_per_minute"]) and 0 <= p["shots_per_minute"] <= .5
                and .005 <= p["quality"] <= .5 for p in r["alternative"])
            rows.append({"formation": formation, "tactics": asdict(tactics), "all_attack_instructions": instructions,
                         "win": r["alternative_wdl"]["win"], "win_delta_pp": r["delta_pp"]["win"]})
        rows.sort(key=lambda row: row["win"], reverse=True)
        rankings[key] = {"evaluated": len(rows), "top_five": rows[:5]}
    policy_changes = {"mentality_max": {"mentality": 1}, "pressing_max": {"pressing": 1},
                      "line_max": {"line": 1}, "all_max": dict.fromkeys(asdict(Tactics()), 1)}
    policy_results = {}
    scenarios = {}
    for key, s in {**snapshots, **context, **late_contexts}.items():
        original = s.teams[0].original_plan
        policies = {name: replace(original, tactics=replace(original.tactics, **changes)) for name, changes in policy_changes.items()}
        policies["all_attack_instructions"] = replace(original, instructions=legacy.attacking_instructions(original))
        policies["combined"] = replace(policies["all_max"], instructions=legacy.attacking_instructions(original))
        policy_results[key] = {name: {"evaluation": candidate(s, plan), "sensitivity": sensitivity_summary(s, plan)}
                               for name, plan in policies.items()}
        if key not in snapshots:
            continue
        old_plan = legacy_results["scenario_results"][key]["alternative_plan"]
        # Same six intervention intents as 0C; reconstruct typed plan rather than read any provider data.
        plan = replace(original, tactics=Tactics(**old_plan["tactics"]))
        nominal = sample(s, plan)
        finding = sensitivity(s, plan, expected_snapshot_hash=digest(s))
        scenarios[key] = {"result": nominal, "sensitivity": finding, "explanation": explanation_payload(nominal, finding)}
    # Reproduce the broad original line sweep with the same S04 high-line intervention.
    s = snapshots["S04"]
    high = legacy.change(s, line=1)
    reversals = []
    for value in (0, .0625, .125, .25, .5):
        old = legacy.evaluate(s, high, coefficients=replace(legacy.Coefficients(), line_exposure_quality=value))
        new = candidate(s, high, coefficients=replace(CandidateCoefficients(), line_exposure_quality=value))
        reversals.append({"coefficient": value, "legacy_win_delta_pp": old["win_delta_pp"],
                          "candidate_win_delta_pp": new["delta_pp"]["win"], "candidate": new})
    # Candidate E01-E12 retain the mechanisms, with explicit checks rather than assuming legacy tests apply.
    pressure = []
    for directness in (.1, .9):
        s = snapshots["S01"]
        rival = replace(s.teams[1], original_plan=replace(s.teams[1].original_plan,
                        tactics=replace(s.teams[1].original_plan.tactics, directness=directness)))
        s = replace(s, teams=(s.teams[0], rival))
        pressure.append(candidate(s, legacy.change(s, pressing=1)))
    lines = {key: candidate(snapshots[key], legacy.change(snapshots[key], line=1)) for key in ("S02", "S04")}
    widths = []
    for width in (.1, .9):
        s = snapshots["S02"]  # fixed low line; isolates defensive-width matchup
        s = replace(s, teams=(s.teams[0], replace(s.teams[1], profile=Profile(width, .3))))
        widths.append(candidate(s, legacy.change(s, width=1)))
    s = snapshots["S04"]
    plan = replace(legacy.change(s, mentality=1), instructions=legacy.attacking_instructions(s.teams[0].original_plan))
    aggression = candidate(s, plan)
    s = snapshots["S06"]
    late = replace(s, minute=80, remaining_minutes=10, period="2H")
    late_parameters = candidate(late, legacy.change(late, mentality=1))["alternative"][0]
    early_parameters = candidate(s, legacy.change(s, mentality=1))["alternative"][0]
    horizon_ratio = (late_parameters["horizon"] * late_parameters["shots_per_minute"] /
                     (early_parameters["horizon"] * early_parameters["shots_per_minute"]))
    swap = replace(s, teams=tuple(reversed(s.teams)), score=tuple(reversed(s.score)))
    experiments = {
        "E01": scenarios["S01"]["result"]["baseline"] == scenarios["S01"]["result"]["alternative"],
        "E02": pressure[0]["alternative"][0]["shots_per_minute"] > pressure[1]["alternative"][0]["shots_per_minute"],
        "E03": lines["S04"]["alternative"][1]["quality"] > lines["S02"]["alternative"][1]["quality"],
        "E04": widths[0]["delta_pp"]["win"] > widths[1]["delta_pp"]["win"],
        "E05": all(aggression["alternative"][i]["shots_per_minute"] * aggression["alternative"][i]["quality"] >
                       aggression["baseline"][i]["shots_per_minute"] * aggression["baseline"][i]["quality"] for i in (0, 1)),
        "E06": all(all(row["candidate"]["ledger"] for f, row in table.items() if f != "4-3-3") for table in before_after.values()),
        "E07": math.isclose(horizon_ratio, 10/45),
        "E08": all(all(all(int(v) >= old for v, old in zip(score.split("-"), row["result"]["initial_score"]))
                   for score in row["result"][branch]["final_score_distribution"]) for row in scenarios.values() for branch in ("baseline", "alternative")),
        "E09": bool(scenarios["S06"]["result"]["evidence_warnings"]),
        "E10": all_finite,
        "E11": sample(s, s.teams[0].original_plan)["baseline"]["probabilities"] == sample(swap, s.teams[0].original_plan)["baseline"]["probabilities"],
        "E12": all(math.isfinite(v) for row in scenarios.values() for case in row["sensitivity"]["cases"] for v in case["delta_pp"].values()),
    }
    # Nominal versus incremental analytical sensitivity wall time, measured separately.
    s = snapshots["S04"]
    plan = legacy.change(s, mentality=1, pressing=1, line=1, tempo=1)
    sample(s, plan, 100)
    sensitivity(s, plan, expected_snapshot_hash=digest(s))
    timings = []
    for runs in (500, 2000, 10000):
        seconds = []
        for _ in range(5):
            start = time.perf_counter()
            sample(s, plan, runs)
            seconds.append(time.perf_counter()-start)
        timings.append({"runs": runs, "seconds": seconds, "median_seconds": statistics.median(seconds),
                        "range_seconds": [min(seconds), max(seconds)]})
    sensitivity_times = []
    for _ in range(5):
        start = time.perf_counter()
        sensitivity(s, plan, expected_snapshot_hash=digest(s))
        sensitivity_times.append(time.perf_counter()-start)
    performance = {"environment": legacy_times["environment"], "legacy_rerun": legacy_times["benchmarks"],
                   "candidate_nominal": timings, "additional_sensitivity": {"seconds": sensitivity_times,
                    "median_seconds": statistics.median(sensitivity_times), "cases": 27},
                   "target_pass": next(row["median_seconds"] for row in timings if row["runs"]==2000)<1}
    missing = replace(snapshots["S01"], teams=(replace(snapshots["S01"].teams[0], evidence=Evidence(1, .1, 1)), snapshots["S01"].teams[1]))
    hidden = replace(missing, teams=(replace(missing.teams[0], evidence=Evidence()), missing.teams[1]))
    report = {"model_version": CANDIDATE_VERSION, "coefficients": asdict(CandidateCoefficients()),
              "legacy_experiments": {k: v["pass"] for k, v in legacy_results["experiments"].items()},
              "candidate_experiments": experiments, "before_after_scenarios": before_after,
              "candidate_experiment_qualifications": {
                  "E04_original_positive_narrow_negative_wide": widths[0]["delta_pp"]["win"] > 0 > widths[1]["delta_pp"]["win"],
                  "E04": "Context ordering passes, but the original positive-width-vs-narrow hypothesis fails here. Conserved width reallocates scarce central/box resources; no coefficient tuned to force success.",
                  "E05": "Uses all legal attacking instructions plus mentality1 to test opportunity/exposure.",
                  "E12": "Candidate uses27 coefficient perturbations; original37-case prior/coefficient sweep also rerun unchanged."},
              "controlled_contexts": {k: {"snapshot": asdict(v), "formations": controlled[k]} for k,v in context.items()},
              "extra_match_contexts": {k: asdict(v) for k,v in late_contexts.items()},
              "anti_exploit": rankings, "policy_results": policy_results, "reversals": reversals,
              "scenario_results": scenarios, "candidate_evidence": {"pressure": pressure, "line": lines, "width": widths, "aggression": aggression},
              "missing_evidence": {"poor": candidate(missing, missing.teams[0].original_plan),
                                   "removed_new_snapshot": candidate(hidden, hidden.teams[0].original_plan),
                                   "policy": "Old trusted hash rejects deletion; new incomplete snapshot explicitly insufficient evidence. No claim prior advantage vanishes."},
              "performance": performance}
    (OUTPUT / "phase0d-results.json").write_text(json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    for name, content in original_artifacts.items():
        assert (OUTPUT/name).read_bytes() == content
    print(json.dumps({"legacy_E01_E12": report["legacy_experiments"], "candidate_E01_E12": experiments,
                      "candidates": len(catalog)*len(rankings), "best_formations": {k: v["top_five"][0]["formation"] for k,v in rankings.items()},
                      "candidate_medians_seconds": {row["runs"]: row["median_seconds"] for row in timings},
                      "sensitivity_median_seconds": statistics.median(sensitivity_times), "target_pass": performance["target_pass"]}, indent=2))


if __name__ == "__main__":
    main()
