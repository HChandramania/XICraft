"""Local wall-clock feasibility benchmark; runtime excluded from reproducible model results."""

from dataclasses import replace
import json
import os
import platform
import statistics
import time

from .experiments import OUTPUT
from .monte_carlo import compare
from .synthetic_fixtures import fixtures


def main() -> None:
    snapshot = fixtures()["S04"]
    plan = replace(snapshot.teams[0].original_plan,
                   tactics=replace(snapshot.teams[0].original_plan.tactics, mentality=1, pressing=1, line=1, tempo=1))
    compare(snapshot, plan, runs=100)  # Explicit untimed warm-up.
    benchmark = []
    for runs in (500, 2000, 10000):
        seconds = []
        result = None
        for _ in range(5):
            start = time.perf_counter()
            result = compare(snapshot, plan, runs=runs)
            seconds.append(time.perf_counter() - start)
        errors = {name: result["alternative"]["probabilities"][name] - result["analytical_alternative"][name]
                  for name in ("win", "draw", "loss")}
        benchmark.append({"runs": runs, "repeats": 5, "seconds": seconds, "median_seconds": statistics.median(seconds),
                          "range_seconds": [min(seconds), max(seconds)], "alternative_wdl": result["alternative"]["probabilities"],
                          "error_vs_analytical": errors, "mc_se": result["alternative"]["probability_mc_se"],
                          "paired_delta_mc_se_pp": result["paired_delta_mc_se_pp"]})
    report = {"environment": {"python": platform.python_version(), "implementation": platform.python_implementation(),
                              "os": platform.platform(), "architecture": platform.machine(), "logical_cpus": os.cpu_count(),
                              "processor": os.environ.get("PROCESSOR_IDENTIFIER", platform.processor()),
                              "dependencies": "Python standard library only"},
              "method": "Full compare(), including validation, rules, paired sampling, analytical reference and provenance hashes; no disk result writes in timed block.",
              "warmup_runs": 100, "benchmarks": benchmark, "provisional_runs": 2000,
              "target_pass": next(r["median_seconds"] for r in benchmark if r["runs"] == 2000) < 1}
    OUTPUT.mkdir(parents=True, exist_ok=True)
    (OUTPUT / "phase0c-benchmarks.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
