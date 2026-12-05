"""0D regressions: resource conservation, model sensitivity and trusted evidence binding."""

from dataclasses import asdict, replace
from pathlib import Path
import math
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from simulation.candidate_rules import (CANDIDATE_VERSION, ROLE_ALLOCATION, CandidateCoefficients,
    allocation, candidate_terms, initiative)
from simulation.contracts import Evidence, FORMATIONS, Instruction, ModelConfig, Profile, digest
from simulation.experiments import attacking_instructions
from simulation.monte_carlo import compare
from simulation.sensitivity import classify, evaluate, explanation_payload, sensitivity
from simulation.synthetic_fixtures import fixtures, plan_for


class HardeningTests(unittest.TestCase):
    def setUp(self):
        self.s = fixtures()["S04"]
        self.plan = self.s.teams[0].original_plan
        self.alt = replace(self.plan, tactics=replace(self.plan.tactics, line=1))
        self.trusted = digest(self.s)

    def evaluate(self, plan, snapshot=None, **kwargs):
        s = snapshot or self.s
        return evaluate(s, plan, expected_snapshot_hash=digest(s), **kwargs)

    def simulate(self, plan, snapshot=None, **kwargs):
        s = snapshot or self.s
        return compare(s, plan, expected_snapshot_hash=digest(s), coefficients=CandidateCoefficients(), **kwargs)

    def test_all_role_budgets_conserve_resources(self):
        for role, values in ROLE_ALLOCATION.items():
            self.assertAlmostEqual(sum(values), 0 if role == "GK" else 1)
            self.assertTrue(all(v >= 0 for v in values))
        for formation in FORMATIONS:
            plan = plan_for(self.s.teams[0], formation)
            for instructions in ((), attacking_instructions(plan)):
                for width in (0, .5, 1):
                    changed = replace(plan, instructions=instructions, tactics=replace(plan.tactics, width=width))
                    values = asdict(allocation(changed)).values()
                    self.assertAlmostEqual(sum(values), 1)
                    self.assertTrue(all(0 <= v <= 1 for v in values))

    def test_attack_instruction_transfers_cover_instead_of_creating_resource(self):
        player = self.plan.assignments[2].player_id
        alt = replace(self.plan, instructions=(Instruction(player, "support_attack"),))
        before, after = allocation(self.plan), allocation(alt)
        self.assertLess(after.cover, before.cover)
        self.assertGreater(after.box, before.box)
        self.assertAlmostEqual(before.cover-after.cover, after.box-before.box)

    def test_width_transfers_attack_without_free_cover_or_box_bonus(self):
        wide = allocation(replace(self.plan, tactics=replace(self.plan.tactics, width=1)))
        neutral = allocation(self.plan)
        self.assertEqual(wide.cover, neutral.cover)
        self.assertLess(wide.box, neutral.box)
        self.assertGreater(wide.wide, neutral.wide)

    def test_formation_name_cannot_add_bonus_when_role_slots_identical(self):
        same_roles = {formation: FORMATIONS["4-3-3"] for formation in FORMATIONS}
        values = []
        with patch("simulation.candidate_rules.FORMATIONS", same_roles):
            for formation in FORMATIONS:
                plan = replace(self.plan, formation=formation)
                values.append(candidate_terms(self.s.teams[0], plan, self.s.teams[1], self.s.teams[1].original_plan, CandidateCoefficients()))
        self.assertTrue(all(v == values[0] for v in values))

    def test_player_identity_and_assignment_order_do_not_create_bonus(self):
        reordered = replace(self.plan, assignments=tuple(reversed(self.plan.assignments)))
        self.assertEqual(allocation(reordered), allocation(self.plan))
        assignments = list(self.plan.assignments)
        a, b = assignments[2], assignments[8]
        assignments[2] = replace(a, player_id=b.player_id)
        assignments[8] = replace(b, player_id=a.player_id)
        self.assertEqual(allocation(replace(self.plan, assignments=tuple(assignments))), allocation(self.plan))

    def test_formation_context_differences_remain_and_old_dominance_is_not_forced(self):
        values = {}
        for key in ("S01", "S02", "S05"):
            s = fixtures()[key]
            values[key] = {f: self.evaluate(plan_for(s.teams[0], f), s)["delta_pp"]["win"] for f in FORMATIONS}
        self.assertGreater(values["S01"]["3-5-2"], 0)
        self.assertLess(values["S02"]["3-5-2"], 0)
        self.assertGreater(values["S05"]["4-4-2"], values["S05"]["3-5-2"])

    def test_shared_initiative_does_not_sum_duplicate_attack_channels(self):
        mentality = replace(self.plan, tactics=replace(self.plan.tactics, mentality=1))
        tempo = replace(self.plan, tactics=replace(self.plan.tactics, tempo=1))
        both = replace(self.plan, tactics=replace(self.plan.tactics, mentality=1, tempo=1))
        self.assertEqual(initiative(mentality), .5)
        self.assertEqual(initiative(tempo), .5)
        self.assertEqual(initiative(both), 1)
        result = self.evaluate(both)
        self.assertEqual(len([r for r in result["ledger"] if r["rule_id"] == "C02" and r["team_id"] == self.s.controlled_team_id and r["variable"] == "log_rate"]), 1)

    def test_pressing_is_not_counted_again_as_a_structural_modifier(self):
        rival = self.s.teams[1]
        pressed = replace(rival.original_plan, tactics=replace(rival.original_plan.tactics, pressing=1))
        before = candidate_terms(self.s.teams[0], self.plan, rival, rival.original_plan, CandidateCoefficients())
        after = candidate_terms(self.s.teams[0], self.plan, rival, pressed, CandidateCoefficients())
        self.assertEqual(before[("C01", "log_rate")], after[("C01", "log_rate")])

    def test_all_attack_instructions_have_a_cost_when_defending_late_lead(self):
        s = replace(self.s, score=(1, 0), minute=80, remaining_minutes=10, period="2H")
        alt = replace(self.plan, instructions=attacking_instructions(self.plan))
        r = self.evaluate(alt, s)
        self.assertLess(r["delta_pp"]["win"], 0)
        self.assertGreater(r["alternative"][1]["quality"], r["baseline"][1]["quality"])

    def test_pressure_is_contextual(self):
        outputs = []
        for directness in (.1, .9):
            rival = replace(self.s.teams[1], original_plan=replace(self.s.teams[1].original_plan,
                tactics=replace(self.s.teams[1].original_plan.tactics, directness=directness)))
            s = replace(self.s, teams=(self.s.teams[0], rival))
            p = replace(self.plan, tactics=replace(self.plan.tactics, pressing=1))
            outputs.append(self.evaluate(p, s)["delta_pp"]["win"])
        self.assertGreater(outputs[0], outputs[1])

    def test_candidate_noop_reproducible_and_snapshots_opposition_immutable(self):
        result = self.simulate(self.plan, runs=200)
        self.assertEqual(result, self.simulate(self.plan, runs=200))
        self.assertEqual(result["baseline"], result["alternative"])
        self.assertEqual(result["rule_ledger"], [])
        changed = self.simulate(self.alt, runs=200)
        self.assertEqual(result["baseline"], changed["baseline"])
        self.assertEqual(result["opposition_policy"], changed["opposition_policy"])
        self.assertEqual(digest(self.s), self.trusted)
        self.assertEqual(result["model_version"], CANDIDATE_VERSION)

    def test_deleting_evidence_requires_new_trusted_snapshot(self):
        removed = replace(self.s, teams=(replace(self.s.teams[0], evidence=Evidence()), self.s.teams[1]))
        with self.assertRaises(ValueError):
            compare(removed, self.plan, coefficients=CandidateCoefficients(), expected_snapshot_hash=self.trusted, runs=10)
        with self.assertRaises(ValueError):
            sensitivity(removed, self.plan, expected_snapshot_hash=self.trusted)
        with self.assertRaises(ValueError):
            compare(self.s, self.plan, coefficients=CandidateCoefficients(), runs=10)

    def test_missing_data_is_explicit_and_prevents_directional_confidence(self):
        s = fixtures()["S06"]
        plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, mentality=1))
        result = self.simulate(plan, s, runs=20)
        finding = sensitivity(s, plan, expected_snapshot_hash=digest(s))
        self.assertTrue(result["evidence_warnings"])
        self.assertEqual(result["interpretation_status"], "insufficient evidence")
        self.assertEqual(finding["outcomes"]["win"]["classification"], "insufficient evidence")

    def test_deterministic_sensitivity_binds_plan_and_reports_finite_range(self):
        a = sensitivity(self.s, self.alt, expected_snapshot_hash=self.trusted)
        self.assertEqual(a, sensitivity(self.s, self.alt, expected_snapshot_hash=self.trusted))
        self.assertEqual(a["tested_configurations"], 27)
        self.assertEqual(a["nominal_delta_pp"], self.evaluate(self.alt)["delta_pp"])
        for finding in a["outcomes"].values():
            low, high = finding["range_pp"]
            self.assertTrue(math.isfinite(low) and low <= high)

    def test_sign_reversal_is_analytical_not_sampling_and_classified_honestly(self):
        values = [self.evaluate(self.alt, coefficients=replace(CandidateCoefficients(), line_exposure_quality=value))["delta_pp"]["win"]
                  for value in (.0625, .5)]
        self.assertGreater(values[0], 0)
        self.assertLess(values[1], 0)
        report = classify(values, False)
        self.assertTrue(report["crosses_zero"])
        self.assertFalse(report["direction_stable"])
        self.assertEqual(report["classification"], "sensitive to tested assumptions")

    def test_local_perturbations_detect_an_actual_combined_policy_reversal(self):
        s = fixtures()["S01"]
        plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics,
                       mentality=1, pressing=1, line=1, width=1, tempo=1, directness=1))
        finding = sensitivity(s, plan, expected_snapshot_hash=digest(s))
        self.assertGreater(finding["nominal_delta_pp"]["win"], 0)
        self.assertTrue(finding["outcomes"]["win"]["crosses_zero"])
        self.assertEqual(finding["outcomes"]["win"]["classification"], "sensitive to tested assumptions")

    def test_original_width_direction_hypothesis_is_not_artificially_enforced(self):
        s = fixtures()["S02"]
        deltas = []
        for width in (.1, .9):
            context = replace(s, teams=(s.teams[0], replace(s.teams[1], profile=Profile(width, .3))))
            plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, width=1))
            deltas.append(self.evaluate(plan, context)["delta_pp"]["win"])
        self.assertGreater(deltas[0], deltas[1])
        self.assertLess(deltas[0], 0)  # Narrow-block benefit is not guaranteed when central access is sacrificed.

    def test_candidate_noop_at_parameter_bounds_and_both_controlled_sides(self):
        s = replace(self.s, teams=tuple(replace(t, evidence=Evidence(200, 0.0, 200)) for t in self.s.teams))
        for team in s.teams:
            context = replace(s, controlled_team_id=team.team_id)
            result = self.simulate(team.original_plan, context, runs=30)
            self.assertEqual(result["baseline"], result["alternative"])
            self.assertEqual(result["rule_ledger"], [])

    def test_all_enabled_controls_and_instruction_types_affect_eligible_context(self):
        s = fixtures()["S02"]
        original = s.teams[0].original_plan
        for name in asdict(original.tactics):
            p = replace(original, tactics=replace(original.tactics, **{name: 1}))
            self.assertTrue(self.evaluate(p, s)["ledger"], name)
        for action in ("support_attack", "get_forward", "stay_wide", "move_inside"):
            p = replace(original, instructions=(Instruction(original.assignments[8].player_id, action),))
            self.assertTrue(self.evaluate(p, s)["ledger"], action)
        hold = replace(original, instructions=(Instruction(original.assignments[8].player_id, "hold_position"),))
        self.assertFalse(self.evaluate(hold, s)["ledger"])

    def test_extremes_remain_bounded_and_ledger_reconciles(self):
        p = replace(self.plan, tactics=replace(self.plan.tactics, mentality=1, pressing=1, line=1, width=1, tempo=1, directness=1),
                    instructions=attacking_instructions(self.plan))
        result = self.evaluate(p, config=ModelConfig(coefficient_scale=2))
        for team in self.s.teams:
            for variable, limit in (("log_rate", .5), ("logit_quality", .6)):
                total = math.fsum(e["contribution"] for e in result["ledger"] if e["team_id"] == team.team_id and e["variable"] == variable)
                self.assertLessEqual(abs(total), limit + 1e-12)
        for row in result["alternative"]:
            self.assertTrue(0 <= row["shots_per_minute"] <= .5 and .005 <= row["quality"] <= .5)

    def test_candidate_monte_carlo_still_agrees_with_analytical(self):
        result = self.simulate(self.alt, runs=20000)
        for key in ("win", "draw", "loss"):
            p = result["analytical_alternative"][key]
            self.assertLess(abs(result["alternative"]["probabilities"][key]-p), 6*math.sqrt(p*(1-p)/20000)+1/20000)
        for branch in ("baseline", "alternative"):
            self.assertAlmostEqual(sum(result[branch]["probabilities"].values()), 1)
            for event in result[branch]["representative_timeline"]:
                self.assertTrue(self.s.minute <= event["minute"] < 90)

    def test_explanation_payload_is_bound_and_separates_numbers_from_hypotheses(self):
        result = self.simulate(self.alt, runs=50)
        finding = sensitivity(self.s, self.alt, expected_snapshot_hash=self.trusted)
        payload = explanation_payload(result, finding)
        self.assertEqual(payload["analytical_delta_pp"], finding["nominal_delta_pp"])
        self.assertEqual(payload["sampled_delta_pp"], result["probability_delta_pp"])
        self.assertTrue(all("hypothesis" in e["status"] for e in payload["computed_effects"]))
        bad = {**finding, "snapshot_hash": "different"}
        with self.assertRaises(ValueError): explanation_payload(result, bad)
        bad = {**finding, "plan_hash": "different"}
        with self.assertRaises(ValueError): explanation_payload(result, bad)

    def test_invalid_coefficients_rejected(self):
        for value in (-.1, float("nan"), 1.1, True):
            with self.assertRaises(ValueError):
                self.evaluate(self.alt, coefficients=replace(CandidateCoefficients(), structure_rate=value))

    def test_candidate_payload_cannot_mix_baseline_estimator_or_legacy_coefficients(self):
        from simulation.tactical_rules import Coefficients
        with self.assertRaises(ValueError):
            self.simulate(self.alt, runs=10, baseline_method="prior")
        with self.assertRaises(ValueError):
            self.evaluate(self.alt, coefficients=Coefficients())
        with self.assertRaises(ValueError):
            sensitivity(self.s, self.alt, expected_snapshot_hash=self.trusted, coefficients=Coefficients())
