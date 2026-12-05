"""Mathematical/internal checks with predeclared statistical tolerances."""

from dataclasses import replace
from pathlib import Path
import math
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from simulation.baseline import Parameters, estimate
from simulation.contracts import Evidence, ModelConfig, digest
from simulation.monte_carlo import compare
from simulation.poisson_reference import analytical, poisson_mass, poisson_ppf, sample_goal_reference
from simulation.synthetic_fixtures import fixtures


class SimulationTests(unittest.TestCase):
    def test_reproducibility_no_change_and_input_opposition_unchanged(self):
        s = fixtures()["S01"]
        fingerprint = digest(s)
        original = s.teams[0].original_plan
        a = compare(s, original, runs=500)
        self.assertEqual(a, compare(s, original, runs=500))
        self.assertEqual(a["baseline"], a["alternative"])
        self.assertEqual(a["probability_delta_pp"], {"win": 0, "draw": 0, "loss": 0})
        self.assertEqual(digest(s), fingerprint)
        self.assertEqual(s.teams[1].original_plan, fixtures()["S01"].teams[1].original_plan)

    def test_changed_event_count_does_not_change_baseline_stream(self):
        s = fixtures()["S04"]
        original = s.teams[0].original_plan
        alternative = replace(original, tactics=replace(original.tactics, mentality=1, tempo=1))
        neutral = compare(s, original, runs=500)
        changed = compare(s, alternative, runs=500)
        self.assertEqual(neutral["baseline"], changed["baseline"])
        prefix = compare(s, alternative, runs=1)
        self.assertEqual(prefix["alternative"]["representative_timeline"], changed["alternative"]["representative_timeline"])

    def test_no_change_equality_even_when_baseline_is_capped(self):
        s = fixtures()["S01"]
        s = replace(s, teams=tuple(replace(t, evidence=Evidence(200, 0.0, 200)) for t in s.teams))
        result = compare(s, s.teams[0].original_plan, runs=100)
        self.assertEqual(result["baseline"], result["alternative"])
        self.assertEqual(result["rule_ledger"], [])

    def test_single_run_uncertainty_not_estimable(self):
        s = fixtures()["S01"]
        result = compare(s, s.teams[0].original_plan, runs=1)
        self.assertTrue(all(value is None for value in result["paired_delta_mc_se_pp"].values()))

    def test_normalization_score_preservation_and_timeline_actual_counts(self):
        for s in fixtures().values():
            result = compare(s, s.teams[0].original_plan, runs=500)
            branch = result["baseline"]
            self.assertAlmostEqual(sum(branch["probabilities"].values()), 1)
            self.assertAlmostEqual(sum(branch["final_score_distribution"].values()), 1)
            for probability in branch["probabilities"].values():
                self.assertTrue(math.isfinite(probability) and 0 <= probability <= 1)
            for scoreline in branch["final_score_distribution"]:
                self.assertTrue(all(v >= old for v, old in zip(map(int, scoreline.split("-")), s.score)))
            for event in branch["representative_timeline"]:
                self.assertTrue(s.minute <= event["minute"] <= 90)
                self.assertTrue(0 <= event["quality"] <= 1)
            counts = [sum(e["goal"] and e["team_id"] == t.team_id for e in branch["representative_timeline"]) for t in s.teams]
            self.assertEqual(branch["representative_final_score"], [s.score[i] + counts[i] for i in range(2)])
            self.assertEqual(branch["representative_run_index"], 0)

    def test_zero_horizon_is_exact_existing_outcome(self):
        s = replace(fixtures()["S01"], minute=90, remaining_minutes=0, period="2H", score=(2, 1))
        r = compare(s, s.teams[0].original_plan, runs=500)
        self.assertEqual(r["baseline"]["probabilities"], {"win": 1, "draw": 0, "loss": 0})
        self.assertEqual(r["baseline"]["final_score_distribution"], {"2-1": 1})
        self.assertEqual(r["baseline"]["representative_timeline"], [])

    def test_late_horizon_and_first_half_boundary(self):
        s = fixtures()["S06"]
        late = replace(s, minute=80, remaining_minutes=10, period="2H")
        early = replace(s, minute=0, remaining_minutes=90, period="1H")
        self.assertAlmostEqual(estimate(late)[0].expected_goals / estimate(s)[0].expected_goals, 10 / 45)
        self.assertAlmostEqual(estimate(early)[0].expected_shots / estimate(s)[0].expected_shots, 2)
        for current in (late, early):
            compare(current, current.teams[0].original_plan, runs=50)

    def test_missing_zero_quality_and_shots_are_distinct(self):
        s = fixtures()["S01"]
        missing = replace(s, teams=tuple(replace(t, evidence=Evidence()) for t in s.teams))
        zero = replace(s, teams=tuple(replace(t, evidence=Evidence(0, 0, 0)) for t in s.teams))
        self.assertGreater(estimate(missing)[0].expected_shots, estimate(zero)[0].expected_shots)
        self.assertIn("unavailable", " ".join(estimate(missing)[0].provenance))
        self.assertNotEqual(estimate(missing)[0].provenance, estimate(zero)[0].provenance)

    def test_shrinkage_damps_early_sparse_extrapolation(self):
        s = replace(fixtures()["S01"], minute=1, remaining_minutes=89, period="1H")
        s = replace(s, teams=tuple(replace(t, evidence=Evidence(1, 0.8, 1)) for t in s.teams))
        self.assertLess(estimate(s)[0].shots_per_minute, estimate(s, method="extrapolation")[0].shots_per_minute)
        self.assertLess(estimate(s)[0].quality, estimate(s, method="extrapolation")[0].quality)

    def test_analytic_poisson_known_cases_and_inverse(self):
        a = Parameters("a", 0, 0.1, 45)
        b = Parameters("b", 0.1, 0.2, 45)
        r = analytical((a, b), (0, 0), 0)
        self.assertAlmostEqual(r["draw"], math.exp(-0.9), places=11)
        self.assertEqual(r["win"], 0)
        self.assertLess(r["truncated_tail_bound"], 3e-13)
        for mean in (0, 0.1, 2, 10, 45):
            masses, tail = poisson_mass(mean)
            self.assertLess(tail, 2e-13)
            self.assertAlmostEqual(math.fsum(i * p for i, p in enumerate(masses)), mean, places=9)
        self.assertEqual(poisson_ppf(0, 0.999), 0)
        self.assertEqual(poisson_ppf(1, 0), 0)
        self.assertEqual(poisson_ppf(1, math.exp(-1) + 1e-8), 1)

    def test_shot_thinning_and_goal_reference_agree_with_analysis(self):
        # Six SE plus 1/N is predeclared, not tuned to a sampled outcome.
        s = fixtures()["S01"]
        result = compare(s, s.teams[0].original_plan, runs=20_000)
        params = estimate(s)
        goal_mc = sample_goal_reference(params, s.score, 0, 7331, 20_000)
        for name in ("win", "draw", "loss"):
            p = result["analytical_baseline"][name]
            tolerance = 6 * math.sqrt(p * (1 - p) / 20_000) + 1 / 20_000
            self.assertLess(abs(result["baseline"]["probabilities"][name] - p), tolerance)
            self.assertLess(abs(goal_mc[name] - p), tolerance)
        for row in result["baseline"]["parameters"]:
            for metric in ("shots", "goals"):
                mean = row[f"expected_remaining_{metric}"]
                tolerance = 6 * math.sqrt(mean / 20_000) + 1 / 20_000
                self.assertLess(abs(row[f"sample_mean_remaining_{metric}"] - mean), tolerance)

    def test_team_order_symmetry_and_control_perspective(self):
        s = replace(fixtures()["S01"], score=(1, 0))
        swapped = replace(s, teams=tuple(reversed(s.teams)), score=tuple(reversed(s.score)))
        a = compare(s, s.teams[0].original_plan, runs=500)
        b = compare(swapped, s.teams[0].original_plan, runs=500)
        self.assertEqual(a["baseline"]["probabilities"], b["baseline"]["probabilities"])
        opposite = replace(s, controlled_team_id=s.teams[1].team_id)
        c = compare(opposite, s.teams[1].original_plan, runs=500)
        self.assertEqual(a["baseline"]["probabilities"]["win"], c["baseline"]["probabilities"]["loss"])
        neutral = analytical(estimate(fixtures()["S01"]), (0, 0), 0)
        self.assertAlmostEqual(neutral["win"], neutral["loss"], places=14)

    def test_synthetic_future_bundle_isolation_and_no_provider_import(self):
        s = fixtures()["S01"]
        a = {"snapshot": s, "reveal_only_future": {"final": "poison-a"}}
        b = {"snapshot": s, "reveal_only_future": {"final": "poison-b", "events": ["future"]}}
        self.assertEqual(compare(a["snapshot"], s.teams[0].original_plan, runs=100),
                         compare(b["snapshot"], s.teams[0].original_plan, runs=100))
        # The new numerical package has no provider/file acquisition import or raw-data path.
        for path in (Path(__file__).resolve().parents[2] / "scripts/feasibility/simulation").glob("*.py"):
            text = path.read_text(encoding="utf-8")
            self.assertNotIn("data/raw", text)
            self.assertNotIn("inspect_sources", text)
            self.assertNotIn("urllib", text)

    def test_invalid_run_seed_and_sampler_inputs(self):
        s = fixtures()["S01"]
        for kwargs in ({"runs": 0}, {"runs": True}, {"seed": -1}, {"seed": True}, {"runs": 100001}):
            with self.assertRaises(ValueError):
                compare(s, s.teams[0].original_plan, **kwargs)
        for mean in (-1, float("nan"), 101):
            with self.assertRaises(ValueError):
                poisson_ppf(mean, 0.5)
