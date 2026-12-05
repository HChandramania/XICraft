"""Inverse Poisson CDF, tail-bounded analytical outcomes, and goal-level sampler."""

from __future__ import annotations

import math
from random import Random
from .baseline import Parameters


def poisson_ppf(mean: float, uniform: float) -> int:
    if not math.isfinite(mean) or not 0 <= mean <= 100 or not 0 <= uniform < 1:
        raise ValueError("Invalid Poisson inverse input")
    if mean == 0:
        return 0
    probability = math.exp(-mean)
    cumulative = probability
    count = 0
    while uniform > cumulative:
        count += 1
        probability *= mean / count
        updated = cumulative + probability
        if updated == cumulative:
            # A floating-point CDF can finish below 1 by a few ulps; residual is negligible.
            return count
        cumulative = updated
    return count


def poisson_mass(mean: float, tolerance: float = 1e-13) -> tuple[list[float], float]:
    if not math.isfinite(mean) or not 0 <= mean <= 100 or not 0 < tolerance < 1e-6:
        raise ValueError("Invalid Poisson reference bounds")
    values = [math.exp(-mean)]
    cumulative = values[0]
    while 1 - cumulative > tolerance:
        values.append(values[-1] * mean / len(values))
        new_sum = math.fsum(values)
        if new_sum == cumulative:
            break
        cumulative = new_sum
    return values, max(0.0, 1 - cumulative)


def analytical(parameters: tuple[Parameters, ...], score: tuple[int, int], controlled: int) -> dict:
    mass_a, tail_a = poisson_mass(parameters[0].expected_goals)
    mass_b, tail_b = poisson_mass(parameters[1].expected_goals)
    outcomes = [0.0, 0.0, 0.0]
    distribution = {}
    for a, pa in enumerate(mass_a):
        for b, pb in enumerate(mass_b):
            final = (score[0] + a, score[1] + b)
            difference = final[controlled] - final[1 - controlled]
            outcomes[0 if difference > 0 else 1 if difference == 0 else 2] += pa * pb
            distribution[f"{final[0]}-{final[1]}"] = pa * pb
    total = math.fsum(outcomes)
    return {"win": outcomes[0] / total, "draw": outcomes[1] / total, "loss": outcomes[2] / total,
            "truncated_tail_bound": tail_a + tail_b, "final_score_distribution": distribution}


def sample_goal_reference(parameters: tuple[Parameters, ...], score: tuple[int, int], controlled: int,
                          seed: int, runs: int) -> dict:
    rng = Random(seed)
    counts = [0, 0, 0]
    for _ in range(runs):
        goals = [poisson_ppf(p.expected_goals, rng.random()) for p in parameters]
        final = [score[i] + goals[i] for i in range(2)]
        difference = final[controlled] - final[1 - controlled]
        counts[0 if difference > 0 else 1 if difference == 0 else 2] += 1
    return dict(zip(("win", "draw", "loss"), (n / runs for n in counts)))
