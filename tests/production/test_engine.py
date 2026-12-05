"""Exact kernel parity plus integration invariants of production adaptation."""
import copy
from dataclasses import asdict, replace
import math
import unittest
from backend.app import engine
from backend.app.config import COEFFICIENTS, NUMERICAL_CONFIG
from backend.app.domain import MatchState, TacticalConfig
from backend.app.scenarios import scenario
from backend.app.schemas import SimulationRequest
from backend.app.service import run_simulation
from scripts.feasibility.simulation.contracts import digest, FORMATIONS, Instruction, Profile
from scripts.feasibility.simulation.monte_carlo import compare
from scripts.feasibility.simulation.sensitivity import evaluate, sensitivity
from scripts.feasibility.simulation.synthetic_fixtures import fixtures, plan_for


class EngineTests(unittest.TestCase):
    def request(self, key="S02", **kwargs):
        s = scenario(key)
        return SimulationRequest(snapshot=s.snapshot, controlled_team_id=s.suggested_controlled_team_id,
                                 alternative=s.suggested_alternative, runs=100, **kwargs)

    def test_exact_original_phase0d_fixture_parity(self):
        # This comparison includes all numeric fields, hashes and actual sampled events.
        req = self.request()
        original = fixtures()["S02"]
        alternative = replace(original.teams[0].original_plan, tactics=replace(original.teams[0].original_plan.tactics, width=1))
        self.assertEqual(req.snapshot.to_kernel("Aster"), original)
        raw = engine.simulate(req.snapshot, "Aster", req.alternative, seed=req.seed, runs=req.runs)
        reference = compare(original, alternative, coefficients=COEFFICIENTS, expected_snapshot_hash=digest(original), runs=req.runs, seed=req.seed)
        self.assertEqual(raw, reference)
        self.assertEqual(engine.sensitivity_report(req.snapshot, "Aster", req.alternative),
                         sensitivity(original, alternative, expected_snapshot_hash=digest(original)))

    def test_changed_fixture_and_both_sides_parity(self):
        for key in ("S02", "S04"):
            req = self.request(key)
            for team in req.snapshot.teams:
                frozen = req.snapshot.to_kernel(team.team_id)
                alt = team.original_plan
                raw = engine.simulate(req.snapshot, team.team_id, alt, seed=18, runs=50)
                reference = compare(frozen, alt.to_kernel(), coefficients=COEFFICIENTS, expected_snapshot_hash=digest(frozen), seed=18, runs=50)
                self.assertEqual(raw, reference)

    def test_all_formation_and_instruction_parity(self):
        req = self.request()
        snapshot = req.snapshot.to_kernel("Aster")
        for formation in FORMATIONS:
            alternative = plan_for(snapshot.teams[0], formation)
            alternative = replace(alternative, instructions=(Instruction(alternative.assignments[8].player_id, "support_attack"),))
            production_plan = TacticalConfig.model_validate(asdict(alternative))
            result = engine.simulate(req.snapshot, "Aster", production_plan, seed=913, runs=30)
            reference = compare(snapshot, alternative, config=NUMERICAL_CONFIG, coefficients=COEFFICIENTS,
                                expected_snapshot_hash=digest(snapshot), seed=913, runs=30)
            self.assertEqual(result, reference)

    def test_direct_engine_rejects_unsupported_run_count(self):
        req = self.request()
        for runs in (0, 10001, True):
            with self.assertRaises(ValueError):
                engine.simulate(req.snapshot, "Aster", req.alternative, seed=19, runs=runs)

    def test_seed_reproducibility_and_opposition_immutability(self):
        req = self.request()
        before = req.snapshot.model_dump_json()
        first = run_simulation(req)
        self.assertEqual(first, run_simulation(req))
        self.assertEqual(before, req.snapshot.model_dump_json())
        self.assertEqual(first.opposition_policy.fixed_plan, req.snapshot.teams[1].original_plan)
        with self.assertRaises(ValueError):
            first.opposition_policy.fixed_plan.tactics.line = 1

    def test_nochange_equality_and_baseline_pairing(self):
        req = self.request()
        original = req.snapshot.teams[0].original_plan
        noop = SimulationRequest(snapshot=req.snapshot, controlled_team_id="Aster", alternative=original, runs=100)
        result = run_simulation(noop)
        self.assertEqual(result.baseline, result.alternative)
        self.assertEqual(result.rule_ledger, ())
        self.assertEqual(result.baseline, run_simulation(req).baseline)

    def test_probability_score_and_actual_timeline_consistency(self):
        for key in ("S02", "S04"):
            req = self.request(key)
            result = run_simulation(req)
            raw = engine.simulate(req.snapshot, req.controlled_team_id, req.alternative, seed=req.seed, runs=req.runs)
            for name in ("baseline", "alternative"):
                branch = getattr(result, name)
                self.assertAlmostEqual(sum(branch.probabilities.model_dump().values()), 1)
                self.assertAlmostEqual(sum(branch.final_score_distribution.values()), 1)
                for scoreline in branch.final_score_distribution:
                    self.assertTrue(all(new >= old for new, old in zip(map(int, scoreline.split("-")), req.snapshot.score)))
                score = list(req.snapshot.score)
                for actual, reference in zip(branch.representative_timeline, raw[name]["representative_timeline"], strict=True):
                    self.assertEqual(actual.model_dump(exclude={"event_type", "running_score"}), reference)
                    self.assertTrue(req.snapshot.minute <= actual.minute < 90)
                    score[result.team_order.index(actual.team_id)] += int(actual.goal)
                    self.assertEqual(actual.running_score, tuple(score))
                self.assertEqual(tuple(score), branch.representative_final_score)

    def test_zero_and_first_half_horizons(self):
        req = self.request()
        for minute, remaining, period, status in ((90, 0, "2H", "in_play"), (0, 90, "1H", "in_play")):
            data = req.snapshot.model_dump(mode="json")
            data.update(minute=minute, remaining_minutes=remaining, period=period, match_status=status)
            if minute == 0:
                for t in data["teams"]:
                    t["evidence"] = {"shots": 0}
            s = MatchState.model_validate(data)
            r = run_simulation(SimulationRequest(snapshot=s, alternative=req.alternative, controlled_team_id="Aster", runs=20))
            if minute == 90:
                self.assertEqual(r.baseline.final_score_distribution, {"0-1": 1})
                self.assertFalse(r.alternative.representative_timeline)
            else:
                self.assertEqual(r.context.horizon_minutes, 90)

    def test_missingness_distinguishes_observed_zero(self):
        req = self.request()
        estimates = []
        for evidence in ({}, {"shots": 0, "quality_sum": 0, "shots_with_quality": 0}):
            data = req.snapshot.model_dump(mode="json")
            for t in data["teams"]:
                t["evidence"] = evidence
            s = MatchState.model_validate(data)
            r = run_simulation(SimulationRequest(snapshot=s, alternative=req.alternative, controlled_team_id="Aster", runs=20))
            self.assertEqual(r.sensitivity.outcomes.win.classification, "insufficient evidence")
            self.assertTrue(r.missing_data)
            estimates.append(r.baseline.parameters[0].expected_remaining_shots)
        self.assertGreater(estimates[0], estimates[1])

    def test_resources_contextual_controls_and_instructions(self):
        req = self.request()
        frozen = req.snapshot.to_kernel("Aster")
        for formation in FORMATIONS:
            plan = plan_for(frozen.teams[0], formation)
            self.assertAlmostEqual(sum(asdict(engine.allocation(plan)).values()), 1)
        original = frozen.teams[0].original_plan
        for name in asdict(original.tactics):
            alt = replace(original, tactics=replace(original.tactics, **{name: 1}))
            changed, ledger = engine.apply(frozen, alt, engine.estimate(frozen), NUMERICAL_CONFIG, COEFFICIENTS)
            self.assertTrue(ledger, name)
        for action in ("support_attack", "get_forward", "stay_wide", "move_inside"):
            alt = replace(original, instructions=(Instruction(original.assignments[8].player_id, action),))
            _, ledger = engine.apply(frozen, alt, engine.estimate(frozen), NUMERICAL_CONFIG, COEFFICIENTS)
            self.assertTrue(ledger)

    def test_width_failed_hypothesis_and_context_order_preserved(self):
        req = self.request()
        snapshot, alt = engine.numerical_inputs(req.snapshot, "Aster", req.alternative)
        deltas = []
        for width in (.1, .9):
            s = replace(snapshot, teams=(snapshot.teams[0], replace(snapshot.teams[1], profile=Profile(width, .3))))
            deltas.append(evaluate(s, alt, expected_snapshot_hash=digest(s))["delta_pp"]["win"])
        self.assertLess(deltas[0], 0)
        self.assertGreater(deltas[0], deltas[1])

    def test_ledger_reconciles_transformed_and_native_bounds(self):
        req = self.request("S04")
        data = req.alternative.model_dump(mode="json")
        data["tactics"] = {name: 1 for name in data["tactics"]}
        r = run_simulation(SimulationRequest(snapshot=req.snapshot, alternative=TacticalConfig.model_validate(data), controlled_team_id="Aster", runs=30))
        for i, team in enumerate(r.team_order):
            base, alt = r.baseline.parameters[i], r.alternative.parameters[i]
            deltas = {v: math.fsum(e.contribution for e in r.rule_ledger if e.team_id == team and e.variable == v)
                      for v in ("log_rate", "logit_quality", "shots_per_minute", "quality_probability")}
            self.assertLessEqual(abs(deltas["log_rate"]), .5 + 1e-12)
            self.assertLessEqual(abs(deltas["logit_quality"]), .6 + 1e-12)
            self.assertAlmostEqual(alt.shots_per_minute, base.shots_per_minute * math.exp(deltas["log_rate"]) + deltas["shots_per_minute"])
            logit = math.log(base.quality / (1 - base.quality)) + deltas["logit_quality"]
            self.assertAlmostEqual(alt.quality, 1 / (1 + math.exp(-logit)) + deltas["quality_probability"])

    def test_analytical_reference_agreement(self):
        req = self.request("S04")
        raw = engine.simulate(req.snapshot, "Aster", req.alternative, seed=57, runs=10000)
        for key, p in raw["alternative"]["probabilities"].items():
            reference = raw["analytical_alternative"][key]
            self.assertLess(abs(p-reference), 6*math.sqrt(reference*(1-reference)/10000) + 1/10000)

    def test_explanation_numbers_match_results_and_sensitivity_deterministic(self):
        req = self.request()
        r = run_simulation(req)
        self.assertEqual(r.explanation.sampled_delta_pp, r.probability_delta_pp)
        self.assertEqual(r.explanation.analytical_delta_pp, r.sensitivity.nominal_delta_pp)
        self.assertEqual(r.explanation.baseline.probabilities, r.baseline.probabilities)
        self.assertEqual(r.explanation.snapshot_hash, r.snapshot_hash)
        self.assertEqual(len(r.explanation.computed_effects), len(r.rule_ledger))
        self.assertEqual(r.sensitivity.tested_configurations, 27)
        self.assertEqual(r.sensitivity, run_simulation(req).sensitivity)
