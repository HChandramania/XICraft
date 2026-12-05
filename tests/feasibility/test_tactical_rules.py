"""Tests of declared hypotheses, not empirical tactical validation."""

from dataclasses import replace
from pathlib import Path
import math
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from simulation.baseline import estimate
from simulation.contracts import FORMATIONS, INSTRUCTIONS, Instruction, ModelConfig, Profile, validate
from simulation.synthetic_fixtures import fixtures, plan_for
from simulation.tactical_rules import Coefficients, apply


class TacticalTests(unittest.TestCase):
    def parameters(self, snapshot, plan, config=ModelConfig(), coefficients=Coefficients()):
        validate(snapshot, plan, config)
        return apply(snapshot, plan, estimate(snapshot, config), config, coefficients)

    def test_neutrality_exact_parameters_and_empty_ledger(self):
        for snapshot in fixtures().values():
            baseline = estimate(snapshot)
            changed, ledger = self.parameters(snapshot, snapshot.teams[0].original_plan)
            self.assertEqual(changed, baseline)
            self.assertEqual(ledger, ())

    def test_press_context(self):
        s = fixtures()["S01"]
        outputs = []
        for directness in (0.1, 0.9):
            rival = replace(s.teams[1], original_plan=replace(s.teams[1].original_plan,
                            tactics=replace(s.teams[1].original_plan.tactics, directness=directness)))
            context = replace(s, teams=(s.teams[0], rival))
            plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, pressing=1))
            outputs.append(self.parameters(context, plan)[0])
        self.assertGreater(outputs[0][0].shots_per_minute, outputs[1][0].shots_per_minute)
        self.assertGreater(outputs[1][1].quality, outputs[0][1].quality)

    def test_high_line_exposure_is_contextual(self):
        contexts = (fixtures()["S02"], fixtures()["S04"])
        deltas = []
        for s in contexts:
            plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, line=1))
            changed, _ = self.parameters(s, plan)
            deltas.append(changed[1].quality - estimate(s)[1].quality)
        self.assertGreater(deltas[1], deltas[0])

    def test_width_vs_narrow_and_wide(self):
        s = fixtures()["S01"]
        deltas = []
        for width in (0.1, 0.9):
            rival = replace(s.teams[1], profile=Profile(width, 0.5))
            context = replace(s, teams=(s.teams[0], rival))
            plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, width=1))
            changed, _ = self.parameters(context, plan)
            deltas.append(changed[0].shots_per_minute - estimate(context)[0].shots_per_minute)
        self.assertGreater(deltas[0], 0)
        self.assertLess(deltas[1], 0)

    def test_attack_and_wideback_support_have_defensive_cost(self):
        s = fixtures()["S04"]
        original = s.teams[0].original_plan
        plan = replace(original, tactics=replace(original.tactics, mentality=1), instructions=(
            Instruction(s.teams[0].players[1].player_id, "get_forward"),
            Instruction(s.teams[0].players[5].player_id, "get_forward")))
        changed, ledger = self.parameters(s, plan)
        self.assertGreater(changed[0].expected_goals, estimate(s)[0].expected_goals)
        self.assertGreater(changed[1].expected_goals, estimate(s)[1].expected_goals)
        self.assertTrue({"R04", "R06"} <= {e.rule_id for e in ledger})

    def test_every_formation_changes_interpretable_features(self):
        s = fixtures()["S02"]
        base = estimate(s)
        for formation in FORMATIONS:
            if formation == "4-3-3":
                continue
            changed, ledger = self.parameters(s, plan_for(s.teams[0], formation))
            self.assertNotEqual(changed, base, formation)
            self.assertTrue(any(e.rule_id in ("R03", "R04", "R05") for e in ledger))

    def test_each_enabled_tactical_dimension_has_numerical_effect(self):
        s = fixtures()["S04"]
        plan = s.teams[0].original_plan
        for name in ("mentality", "pressing", "line", "width", "tempo", "directness"):
            alt = replace(plan, tactics=replace(plan.tactics, **{name: 1}))
            changed, ledger = self.parameters(s, alt)
            self.assertNotEqual(changed, estimate(s), name)
            self.assertTrue(ledger)

    def test_each_non_hold_instruction_changes_features_in_eligible_case(self):
        s = fixtures()["S02"]
        original = s.teams[0].original_plan
        for action in ("support_attack", "get_forward", "stay_wide", "move_inside"):
            player = s.teams[0].players[8]
            plan = replace(original, instructions=(Instruction(player.player_id, action),))
            self.assertNotEqual(self.parameters(s, plan)[0], estimate(s), action)
        attack = replace(original, instructions=(Instruction(s.teams[0].players[8].player_id, "get_forward"),))
        hold = replace(attack, instructions=(Instruction(s.teams[0].players[8].player_id, "hold_position"),))
        self.assertEqual(self.parameters(s, hold)[0], estimate(s))

    def test_modifier_sum_and_zero_coefficient_sensitivity(self):
        s = fixtures()["S04"]
        plan = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics,
                       mentality=1, pressing=1, line=1, width=1, tempo=1, directness=1))
        for scale in (0, 0.5, 1, 2):
            config = ModelConfig(coefficient_scale=scale)
            changed, ledger = self.parameters(s, plan, config)
            for i, team in enumerate(s.teams):
                for variable, limit in (("log_rate", config.max_log_rate_delta), ("logit_quality", config.max_logit_quality_delta)):
                    total = math.fsum(e.contribution for e in ledger if e.team_id == team.team_id and e.variable == variable)
                    self.assertLessEqual(abs(total), limit + 1e-12)
                self.assertTrue(0 <= changed[i].shots_per_minute <= config.max_rate)
                self.assertTrue(config.min_quality <= changed[i].quality <= config.max_quality)
            if scale == 0:
                self.assertEqual(changed, estimate(s))

    def test_all_dimensions_and_legal_instructions_at_extremes(self):
        from simulation.contracts import Tactics
        for s in fixtures().values():
            for formation in FORMATIONS:
                plan = plan_for(s.teams[0], formation)
                instructions = tuple(Instruction(a.player_id, "get_forward" if "get_forward" in INSTRUCTIONS[FORMATIONS[formation][a.slot]]
                                                 else "support_attack" if a.slot else "hold_position") for a in plan.assignments)
                for level in (0, 1):
                    alt = replace(plan, tactics=Tactics(*([level] * 6)), instructions=instructions)
                    parameters, _ = self.parameters(s, alt, ModelConfig(coefficient_scale=2))
                    self.assertTrue(all(math.isfinite(p.expected_goals) and p.expected_shots >= 0 for p in parameters))

    def test_line_exposure_coefficient_can_reverse_conclusion(self):
        from simulation.poisson_reference import analytical
        s = fixtures()["S04"]
        alternative = replace(s.teams[0].original_plan, tactics=replace(s.teams[0].original_plan.tactics, line=1))
        base = analytical(estimate(s), s.score, 0)["win"]
        deltas = []
        for coefficient in (0.0625, 0.5):
            parameters, _ = self.parameters(s, alternative, coefficients=replace(Coefficients(), line_exposure_quality=coefficient))
            deltas.append(analytical(parameters, s.score, 0)["win"] - base)
        self.assertGreater(deltas[0], 0)
        self.assertLess(deltas[1], 0)
