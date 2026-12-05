"""Synthetic-only contract checks; no provider data imported or read."""

from dataclasses import FrozenInstanceError, replace
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from simulation.contracts import Assignment, Evidence, FORMATIONS, Instruction, ModelConfig, Player, Prior, validate
from simulation.synthetic_fixtures import fixtures, plan_for


class ContractTests(unittest.TestCase):
    def setUp(self):
        self.snapshot = fixtures()["S01"]
        self.team = self.snapshot.teams[0]
        self.plan = self.team.original_plan

    def test_all_six_scenarios_and_five_formations_validate(self):
        for scenario in fixtures().values():
            for formation in FORMATIONS:
                with self.subTest(scenario=scenario.snapshot_id, formation=formation):
                    validate(scenario, plan_for(scenario.teams[0], formation))

    def test_duplicate_slot_player_and_cross_team_identity_rejected(self):
        bad_assignments = (self.plan.assignments[0],) + self.plan.assignments[:-1]
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, assignments=bad_assignments))
        assignments = (Assignment(0, self.team.players[1].player_id),) + self.plan.assignments[1:]
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, assignments=assignments))
        rival = replace(self.snapshot.teams[1], players=self.team.players)
        with self.assertRaises(ValueError):
            validate(replace(self.snapshot, teams=(self.team, rival)), self.plan)

    def test_incompatible_goalkeeper_and_missing_slot_rejected(self):
        assignments = tuple(Assignment(a.slot, self.team.players[1 if a.slot == 0 else 0 if a.slot == 1 else a.slot].player_id)
                            for a in self.plan.assignments)
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, assignments=assignments))
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, assignments=self.plan.assignments[:-1]))

    def test_unsupported_formation_red_card_and_extra_time(self):
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, formation="2-2-6"))
        team = replace(self.team, players=self.team.players[:-1])
        with self.assertRaises(ValueError):
            validate(replace(self.snapshot, teams=(team, self.snapshot.teams[1])), self.plan)
        for period in ("ET", "PEN", "unknown"):
            with self.subTest(period=period), self.assertRaises(ValueError):
                validate(replace(self.snapshot, period=period), self.plan)

    def test_clocks_and_scores_rejected(self):
        for minute, horizon, period in [(44, 45, "1H"), (-1, 91, "1H"), (91, -1, "2H"), (45, 45, "1H"),
                                        (30, 60, "HT"), (float("nan"), 45, "HT")]:
            with self.subTest(minute=minute), self.assertRaises(ValueError):
                validate(replace(self.snapshot, minute=minute, remaining_minutes=horizon, period=period), self.plan)
        for score in [(-1, 0), (1.5, 0), (True, 0), (31, 0)]:
            with self.subTest(score=score), self.assertRaises(ValueError):
                validate(replace(self.snapshot, score=score), self.plan)

    def test_instruction_role_compatibility_and_conflicts(self):
        goalkeeper = self.team.players[0].player_id
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, instructions=(Instruction(goalkeeper, "get_forward"),)))
        player = self.team.players[5].player_id
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, instructions=(Instruction(player, "hold_position"),
                                                                   Instruction(player, "get_forward"))))
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, instructions=(Instruction("absent", "hold_position"),)))

    def test_numeric_ranges_and_evidence_coverage(self):
        for field, value in [("pressing", 1.1), ("tempo", float("inf")), ("mentality", True)]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate(self.snapshot, replace(self.plan, tactics=replace(self.plan.tactics, **{field: value})))
        for evidence in [Evidence(-1), Evidence(True), Evidence(2, 3, 2), Evidence(None, 1, 1), Evidence(2, None, 1),
                         Evidence(2, float("nan"), 2), Evidence(2, 0.2, 3), Evidence(category="observed-provider")]:
            with self.subTest(evidence=evidence), self.assertRaises(ValueError):
                validate(replace(self.snapshot, teams=(replace(self.team, evidence=evidence), self.snapshot.teams[1])), self.plan)

    def test_model_bounds_and_priors(self):
        for config in [ModelConfig(pseudo_minutes=0), ModelConfig(pseudo_shots=0), ModelConfig(coefficient_scale=3),
                       ModelConfig(max_rate=10), ModelConfig(default_prior=Prior(0.8)),
                       ModelConfig(default_prior=Prior(category="calibrated"))]:
            with self.subTest(config=config), self.assertRaises(ValueError):
                validate(self.snapshot, self.plan, config)

    def test_inputs_recursively_immutable_and_mutable_containers_rejected(self):
        with self.assertRaises(FrozenInstanceError):
            self.snapshot.minute = 60
        with self.assertRaises(FrozenInstanceError):
            self.snapshot.teams[1].original_plan.tactics.pressing = 1
        with self.assertRaises(ValueError):
            validate(replace(self.snapshot, teams=list(self.snapshot.teams)), self.plan)
        with self.assertRaises(ValueError):
            validate(self.snapshot, replace(self.plan, assignments=list(self.plan.assignments)))
        player = replace(self.team.players[0], eligible_positions=["GK"])
        with self.assertRaises(ValueError):
            validate(replace(self.snapshot, teams=(replace(self.team, players=(player,) + self.team.players[1:]), self.snapshot.teams[1])), self.plan)
