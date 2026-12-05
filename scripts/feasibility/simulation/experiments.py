"""E01-E12 and finite anti-exploit/sensitivity sweeps over synthetic inputs only."""

from __future__ import annotations

from dataclasses import asdict, replace
from itertools import product
import json
import math
from pathlib import Path

from .baseline import estimate
from .contracts import FORMATIONS, INSTRUCTIONS, Instruction, ModelConfig, Prior, Profile, Tactics, digest, validate
from .monte_carlo import compare
from .poisson_reference import analytical
from .synthetic_fixtures import fixtures, plan_for
from .tactical_rules import Coefficients, apply

OUTPUT = Path(__file__).resolve().parents[3] / "docs" / "feasibility" / "results"


def evaluate(snapshot, plan, config=ModelConfig(), coefficients=Coefficients()):
    validate(snapshot, plan, config)
    base = estimate(snapshot, config)
    alternate, ledger = apply(snapshot, plan, base, config, coefficients)
    index = next(i for i, team in enumerate(snapshot.teams) if team.team_id == snapshot.controlled_team_id)
    reference = analytical(base, snapshot.score, index)
    changed = analytical(alternate, snapshot.score, index)
    return {"baseline": [{**asdict(p), "expected_shots": p.expected_shots, "expected_goals": p.expected_goals} for p in base],
            "alternative": [{**asdict(p), "expected_shots": p.expected_shots, "expected_goals": p.expected_goals} for p in alternate],
            "baseline_wdl": {k: reference[k] for k in ("win", "draw", "loss")},
            "alternative_wdl": {k: changed[k] for k in ("win", "draw", "loss")},
            "win_delta_pp": 100 * (changed["win"] - reference["win"]),
            "rules": sorted({e.rule_id for e in ledger})}


def change(snapshot, **tactics):
    original = snapshot.teams[0].original_plan
    return replace(original, tactics=replace(original.tactics, **tactics))


def attacking_instructions(plan):
    return tuple(Instruction(a.player_id, "get_forward" if "get_forward" in INSTRUCTIONS[FORMATIONS[plan.formation][a.slot]]
                             else "support_attack" if "support_attack" in INSTRUCTIONS[FORMATIONS[plan.formation][a.slot]]
                             else "hold_position") for a in plan.assignments)


def main() -> None:
    scenarios = fixtures()
    original_hashes = {key: digest(s) for key, s in scenarios.items()}
    results = {}
    scenario_results = {}
    for key, s in scenarios.items():
        if key == "S01":
            alternative = s.teams[0].original_plan
        elif key == "S02":
            alternative = change(s, width=1)
        elif key == "S03":
            alternative = change(s, line=0.2, mentality=0.3, tempo=0.4)
        elif key == "S04":
            alternative = change(s, line=1, pressing=1)
        elif key == "S05":
            alternative = change(s, mentality=1, tempo=1)
        else:
            alternative = change(s, mentality=0.7)
        scenario_results[key] = compare(s, alternative)
    neutral = scenario_results["S01"]
    results["E01"] = {"pass": neutral["baseline"] == neutral["alternative"], "evidence": "exact parameter, sample and delta equality"}
    press = {}
    for label, directness in (("short", 0.1), ("direct", 0.9)):
        s = scenarios["S01"]
        rival = replace(s.teams[1], original_plan=replace(s.teams[1].original_plan,
                        tactics=replace(s.teams[1].original_plan.tactics, directness=directness)))
        s = replace(s, teams=(s.teams[0], rival))
        press[label] = evaluate(s, change(s, pressing=1))
    results["E02"] = {"pass": press["short"]["alternative"][0]["shots_per_minute"] > press["direct"]["alternative"][0]["shots_per_minute"],
                      "cases": press}
    line = {key: evaluate(scenarios[key], change(scenarios[key], line=1)) for key in ("S02", "S04")}
    results["E03"] = {"pass": line["S04"]["alternative"][1]["quality"] > line["S02"]["alternative"][1]["quality"], "cases": line}
    width = {}
    for label, value in (("narrow", 0.1), ("wide", 0.9)):
        s = scenarios["S01"]
        rival = replace(s.teams[1], profile=Profile(value, 0.5))
        s = replace(s, teams=(s.teams[0], rival))
        width[label] = evaluate(s, change(s, width=1))
    results["E04"] = {"pass": width["narrow"]["win_delta_pp"] > 0 > width["wide"]["win_delta_pp"], "cases": width}
    s = scenarios["S04"]
    aggressive = replace(change(s, mentality=1), instructions=(Instruction(s.teams[0].players[1].player_id, "get_forward"),
                                                             Instruction(s.teams[0].players[5].player_id, "get_forward")))
    aggression = evaluate(s, aggressive)
    results["E05"] = {"pass": all(aggression["alternative"][i]["expected_goals"] > aggression["baseline"][i]["expected_goals"] for i in (0, 1)),
                      "case": aggression}
    formation_cases = {key: {f: evaluate(s, plan_for(s.teams[0], f)) for f in FORMATIONS} for key, s in scenarios.items()}
    results["E06"] = {"pass": all(any(case["rules"] for f, case in cases.items() if f != "4-3-3") for cases in formation_cases.values()),
                      "cases": formation_cases}
    s = scenarios["S06"]  # missing evidence keeps the prior rate identical at 45 and 80.
    late = replace(s, minute=80, remaining_minutes=10, period="2H")
    horizons = {"45": evaluate(s, change(s, mentality=1)), "80": evaluate(late, change(late, mentality=1))}
    ratio = horizons["80"]["alternative"][0]["expected_shots"] / horizons["45"]["alternative"][0]["expected_shots"]
    results["E07"] = {"pass": math.isclose(ratio, 10 / 45), "ratio": ratio, "cases": horizons}
    preserved = all(all(all(int(v) >= old for v, old in zip(score.split("-"), result["initial_score"]))
                        for score in result[branch]["final_score_distribution"])
                    for result in scenario_results.values() for branch in ("baseline", "alternative"))
    results["E08"] = {"pass": preserved}
    results["E09"] = {"pass": estimate(scenarios["S01"]) != estimate(scenarios["S06"]),
                      "observed_synthetic": [asdict(p) for p in estimate(scenarios["S01"])],
                      "missing": [asdict(p) for p in estimate(scenarios["S06"])]}
    # Finite catalog, not proof over all continuous tactics or player instruction combinations.
    catalog = []
    for formation in FORMATIONS:
        for bits in product((0.0, 1.0), repeat=6):
            catalog.append((formation, Tactics(*bits), False))
        catalog.append((formation, Tactics(), False))
        catalog.append((formation, Tactics(*([1.0] * 6)), True))
    anti = {}
    finite_outputs = True
    for key, s in scenarios.items():
        ranked = []
        for formation, tactics, instruct in catalog:
            plan = plan_for(s.teams[0], formation, tactics)
            if instruct:
                plan = replace(plan, instructions=attacking_instructions(plan))
            case = evaluate(s, plan)
            finite_outputs &= all(math.isfinite(p["expected_goals"]) and 0 <= p["shots_per_minute"] <= 0.5 and 0.005 <= p["quality"] <= 0.5
                                  for p in case["alternative"])
            ranked.append({"formation": formation, "tactics": asdict(tactics), "all_legal_attack_instructions": instruct,
                           "win": case["alternative_wdl"]["win"], "win_delta_pp": case["win_delta_pp"],
                           "expected_goals": [p["expected_goals"] for p in case["alternative"]]})
        ranked.sort(key=lambda row: row["win"], reverse=True)
        all_max = next(row for row in ranked if row["formation"] == "4-3-3" and all(v == 1 for v in row["tactics"].values())
                       and not row["all_legal_attack_instructions"])
        high_press_line = evaluate(s, change(s, pressing=1, line=1))
        anti[key] = {"evaluated": len(ranked), "top_five": ranked[:5], "all_max_433": all_max,
                     "high_press_high_line": high_press_line, "best_neutral_formation": max(formation_cases[key], key=lambda f: formation_cases[key][f]["alternative_wdl"]["win"])}
    results["E10"] = {"pass": finite_outputs, "candidate_count": len(catalog) * len(scenarios)}
    s = scenarios["S01"]
    swapped = replace(s, teams=tuple(reversed(s.teams)), score=tuple(reversed(s.score)))
    result = compare(swapped, s.teams[0].original_plan, runs=2000)
    results["E11"] = {"pass": result["baseline"]["probabilities"] == neutral["baseline"]["probabilities"],
                      "original": neutral["baseline"]["probabilities"], "swapped": result["baseline"]["probabilities"]}
    sensitivity = []
    s = scenarios["S04"]
    high_line = change(s, line=1)
    for coefficient in (0, 0.0625, 0.125, 0.25, 0.5):
        case = evaluate(s, high_line, coefficients=replace(Coefficients(), line_exposure_quality=coefficient))
        sensitivity.append({"parameter": "line_exposure_quality", "value": coefficient, **case})
    for scale in (0, 0.5, 1, 1.5, 2):
        sensitivity.append({"parameter": "coefficient_scale", "value": scale,
                            **evaluate(s, aggressive, ModelConfig(coefficient_scale=scale))})
    for pseudo in (15, 45, 90):
        for prior_rate in (0.06, 0.12, 0.20):
            for prior_quality in (0.05, 0.10, 0.18):
                config = ModelConfig(default_prior=Prior(prior_rate, prior_quality), pseudo_minutes=pseudo)
                sensitivity.append({"parameter": "baseline_prior", "pseudo_minutes": pseudo,
                                    "prior_rate": prior_rate, "prior_quality": prior_quality,
                                    **evaluate(s, aggressive, config)})
    results["E12"] = {"pass": all(math.isfinite(row["win_delta_pp"]) for row in sensitivity), "cases": len(sensitivity),
                      "note": "Finite sensitivity/internal behavior, not coefficient validation."}
    baseline_comparison = []
    from .contracts import Evidence
    for minute, shots in ((1, 1), (5, 0), (45, 6), (80, 10)):
        s = scenarios["S01"]
        s = replace(s, minute=minute, remaining_minutes=90 - minute, period="1H" if minute < 45 else "HT" if minute == 45 else "2H",
                    teams=tuple(replace(t, evidence=Evidence(shots, shots * 0.1, shots)) for t in s.teams))
        baseline_comparison.append({"minute": minute, "shots_synthetic": shots,
                                    "methods": {method: [asdict(p) for p in estimate(s, method=method)]
                                                for method in ("prior", "extrapolation", "shrinkage")}})
    missing_exploit = replace(scenarios["S01"], teams=(replace(scenarios["S01"].teams[0], evidence=Evidence(1, 0.1, 1)), scenarios["S01"].teams[1]))
    hidden = replace(missing_exploit, teams=(replace(missing_exploit.teams[0], evidence=Evidence()), missing_exploit.teams[1]))
    missing_bias = {"poor_observed": evaluate(missing_exploit, missing_exploit.teams[0].original_plan)["baseline_wdl"],
                    "deleted_evidence": evaluate(hidden, hidden.teams[0].original_plan)["baseline_wdl"],
                    "cause": "Replacing poor evidence with a neutral prior can improve estimated outcomes; snapshot ownership is required."}
    # Diagnose the observed formation bias without tuning the chosen coefficients to conceal it.
    ablations = {}
    variants = {
        "unchanged": Coefficients(),
        "remove_box_presence": replace(Coefficients(), box_quality=0),
        "remove_cover": replace(Coefficients(), cover_quality=0),
        "remove_midfield": replace(Coefficients(), midfield_rate=0),
        "remove_wide_back": replace(Coefficients(), wing_support_rate=0, wing_exposure_quality=0),
        "remove_all_R05": replace(Coefficients(), box_quality=0, cover_quality=0, midfield_rate=0),
    }
    for name, coefficients in variants.items():
        cases = {}
        for key, s in scenarios.items():
            values = {formation: evaluate(s, plan_for(s.teams[0], formation), coefficients=coefficients)["win_delta_pp"]
                      for formation in FORMATIONS}
            cases[key] = {"delta_pp": values, "best": max(values, key=values.get)}
        ablations[name] = cases
    assert all(digest(scenarios[key]) == original_hashes[key] for key in scenarios)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    report = {"status": "synthetic uncalibrated research", "experiments": results, "scenario_results": scenario_results,
              "baseline_comparison": baseline_comparison, "anti_exploit": anti, "sensitivity": sensitivity,
              "missing_evidence_exploit": missing_bias, "coefficients": asdict(Coefficients()), "config": asdict(ModelConfig()),
              "formation_ablations": ablations,
              "scenario_hashes": original_hashes, "scenario_inventory": {k: asdict(s) for k, s in scenarios.items()}}
    (OUTPUT / "phase0c-experiments.json").write_text(json.dumps(report, indent=2, allow_nan=False), encoding="utf-8")
    print(json.dumps({"experiments": {key: value["pass"] for key, value in results.items()},
                      "anti_exploit_candidates": len(catalog) * len(scenarios),
                      "best_neutral_formations": {key: value["best_neutral_formation"] for key, value in anti.items()},
                      "sensitivity_high_line_delta_pp": [row["win_delta_pp"] for row in sensitivity if row["parameter"] == "line_exposure_quality"]}, indent=2))


if __name__ == "__main__":
    main()
