"""Paired shot-based Poisson thinning; fixed indexed streams and sampled run-zero timelines."""

from __future__ import annotations

from collections import Counter
from dataclasses import asdict, dataclass
import hashlib
import math
from pathlib import Path
import platform
from random import Random

from .baseline import Parameters, estimate
from .contracts import MODEL_VERSION, ModelConfig, Plan, Snapshot, digest, validate
from .poisson_reference import analytical, poisson_ppf
from .tactical_rules import Coefficients, apply
from .candidate_rules import CANDIDATE_VERSION, CandidateCoefficients


@dataclass(frozen=True, slots=True)
class ShotEvent:
    minute: float
    team_id: str
    goal: bool
    quality: float


def stream_seed(seed: int, team_id: str, channel: str, model_version: str = MODEL_VERSION) -> int:
    data = f"{model_version}|{seed}|{team_id}|{channel}".encode()
    return int.from_bytes(hashlib.sha256(data).digest()[:16], "big")


def implementation_hash() -> str:
    hasher = hashlib.sha256()
    for path in sorted(Path(__file__).parent.glob("*.py")):
        if path.name not in ("experiments.py", "benchmark.py", "hardening.py"):
            hasher.update(path.name.encode())
            hasher.update(path.read_bytes())
    return hasher.hexdigest()


def _branch_summary(parameters: tuple[Parameters, ...], counts: list[int],
                    shots: list[int], goals: list[int], distribution: Counter,
                    timeline: list[ShotEvent], initial: tuple[int, int], runs: int) -> dict:
    return {"probabilities": dict(zip(("win", "draw", "loss"), (v / runs for v in counts))),
        "probability_mc_se": dict(zip(("win", "draw", "loss"),
                                           (None if runs == 1 else math.sqrt((v / runs) * (1 - v / runs) / runs) for v in counts))),
            "parameters": [{**asdict(p), "expected_remaining_shots": p.expected_shots,
                            "expected_remaining_goals": p.expected_goals,
                            "sample_mean_remaining_shots": shots[i] / runs,
                            "sample_mean_remaining_goals": goals[i] / runs,
                            "expected_final_goals": initial[i] + p.expected_goals} for i, p in enumerate(parameters)],
            "final_score_distribution": {f"{a}-{b}": n / runs for (a, b), n in sorted(distribution.items())},
            "representative_run_index": 0,
            "representative_timeline": [asdict(event) for event in sorted(timeline, key=lambda e: (e.minute, e.team_id))],
            "representative_final_score": [initial[i] + sum(e.goal and e.team_id == parameters[i].team_id for e in timeline)
                                           for i in range(2)]}


def compare(snapshot: Snapshot, alternative: Plan, *, seed: int = 20261205, runs: int = 2000,
            config: ModelConfig = ModelConfig(), coefficients: Coefficients | CandidateCoefficients = Coefficients(),
            baseline_method: str = "shrinkage", expected_snapshot_hash: str | None = None) -> dict:
    validate(snapshot, alternative, config)
    candidate = isinstance(coefficients, CandidateCoefficients)
    model_version = CANDIDATE_VERSION if candidate else MODEL_VERSION
    if candidate and expected_snapshot_hash != digest(snapshot):
        raise ValueError("Candidate requires the trusted frozen snapshot hash; evidence changes require a new snapshot")
    if candidate and baseline_method != "shrinkage":
        raise ValueError("The versioned candidate uses shrinkage; other estimators are legacy research comparisons")
    if type(seed) is not int or not 0 <= seed < 2 ** 64 or type(runs) is not int or not 1 <= runs <= 100_000:
        raise ValueError("Invalid seed or run count")
    baseline = estimate(snapshot, config, baseline_method)
    changed, ledger = apply(snapshot, alternative, baseline, config, coefficients)
    parameters = (baseline, changed)
    controlled = next(i for i, t in enumerate(snapshot.teams) if t.team_id == snapshot.controlled_team_id)
    count_streams = [Random(stream_seed(seed, t.team_id, "shot-count", model_version)) for t in snapshot.teams]
    mark_seeds = [stream_seed(seed, t.team_id, "shot-marks", model_version) for t in snapshot.teams]
    outcomes = [[0, 0, 0], [0, 0, 0]]
    shot_totals = [[0, 0], [0, 0]]
    goal_totals = [[0, 0], [0, 0]]
    distributions = [Counter(), Counter()]
    timelines: list[list[ShotEvent]] = [[], []]
    delta_sums = [0, 0, 0]
    delta_squares = [0, 0, 0]
    for run in range(runs):
        final = [list(snapshot.score), list(snapshot.score)]
        for team_index, team in enumerate(snapshot.teams):
            uniform = count_streams[team_index].random()
            counts = [poisson_ppf(branch[team_index].expected_shots, uniform) for branch in parameters]
            # Each run/team restarts its own mark stream. Extra alternative shots cannot
            # consume uniforms needed by later baseline runs or by the other team.
            marks = Random(mark_seeds[team_index] + run)
            for shot_index in range(max(counts)):
                time_u, goal_u = marks.random(), marks.random()
                minute = snapshot.minute + snapshot.remaining_minutes * time_u
                for branch in (0, 1):
                    if shot_index < counts[branch]:
                        param = parameters[branch][team_index]
                        goal = goal_u < param.quality
                        shot_totals[branch][team_index] += 1
                        goal_totals[branch][team_index] += int(goal)
                        final[branch][team_index] += int(goal)
                        if run == 0:
                            timelines[branch].append(ShotEvent(minute, team.team_id, goal, param.quality))
        outcome_indexes = []
        for branch in (0, 1):
            difference = final[branch][controlled] - final[branch][1 - controlled]
            index = 0 if difference > 0 else 1 if difference == 0 else 2
            outcomes[branch][index] += 1
            distributions[branch][tuple(final[branch])] += 1
            outcome_indexes.append(index)
        for index in range(3):
            delta = int(outcome_indexes[1] == index) - int(outcome_indexes[0] == index)
            delta_sums[index] += delta
            delta_squares[index] += delta * delta
    summaries = [_branch_summary(parameters[i], outcomes[i], shot_totals[i], goal_totals[i], distributions[i],
                                 timelines[i], snapshot.score, runs) for i in (0, 1)]
    paired_se = [None if runs == 1 else math.sqrt(max(0, sq - total * total / runs) / (runs - 1) / runs) * 100
                 for total, sq in zip(delta_sums, delta_squares)]
    result = {"model_version": model_version, "snapshot_id": snapshot.snapshot_id, "snapshot_hash": digest(snapshot),
            "config": asdict(config), "config_hash": digest(config), "coefficients": asdict(coefficients),
            "coefficient_hash": digest(coefficients), "implementation_hash": implementation_hash(),
            "rng": "Python random.Random MT19937; SHA256 namespaces; Poisson inverse-CDF v1",
            "python_version": platform.python_version(), "seed": seed, "runs": runs,
            "initial_score": snapshot.score, "intervention_minute": snapshot.minute,
            "horizon_minutes": snapshot.remaining_minutes, "controlled_team_id": snapshot.controlled_team_id,
            "team_order": [t.team_id for t in snapshot.teams],
            "baseline_method": baseline_method,
            "baseline_plan": asdict(next(t.original_plan for t in snapshot.teams if t.team_id == snapshot.controlled_team_id)),
            "alternative_plan": asdict(alternative),
            "opposition_policy": asdict(next(t for t in snapshot.teams if t.team_id != snapshot.controlled_team_id)),
            "baseline": summaries[0], "alternative": summaries[1],
            "probability_delta_pp": dict(zip(("win", "draw", "loss"), (100 * v / runs for v in delta_sums))),
            "paired_delta_mc_se_pp": dict(zip(("win", "draw", "loss"), paired_se)),
            "rule_ledger": [asdict(effect) for effect in ledger],
            "analytical_baseline": analytical(baseline, snapshot.score, controlled),
            "analytical_alternative": analytical(changed, snapshot.score, controlled),
            "assumptions": snapshot.assumptions + ("All tactical coefficients and priors uncalibrated hypotheses.",),
            "data_quality": [{"team_id": t.team_id, "evidence": asdict(t.evidence),
                              "prior": asdict(t.prior or config.default_prior)} for t in snapshot.teams],
            "limitations": ("Independent constant-rate shots, fixed chance quality, no possession chains or score-state adaptation.",
                            "No fatigue, future substitutions/cards, stoppage time or empirical calibration.",
                            "Monte Carlo error is not structural uncertainty or predictive confidence.")}
    if candidate:
        from .sensitivity import evidence_warnings
        result["evidence_warnings"] = evidence_warnings(snapshot)
        result["interpretation_status"] = "insufficient evidence" if result["evidence_warnings"] else "uncalibrated hypothetical comparison"
    return result
