"""Production boundary validation, including immutable nested snapshot state."""
import copy
import unittest
from pydantic import ValidationError
from backend.app.domain import MatchState, TacticalConfig
from backend.app.scenarios import scenario
from backend.app.schemas import SimulationRequest, ValidationRequest
from backend.app.service import validate_request


class DomainTests(unittest.TestCase):
    def setUp(self):
        self.demo = scenario("S02")
        self.data = self.demo.snapshot.model_dump(mode="json")

    def assert_invalid(self, mutate):
        data = copy.deepcopy(self.data)
        mutate(data)
        with self.assertRaises(ValidationError):
            MatchState.model_validate(data)

    def test_valid_json_roundtrip(self):
        self.assertEqual(self.demo.snapshot, MatchState.model_validate_json(self.demo.snapshot.model_dump_json()))

    def test_duplicate_players_and_slots(self):
        self.assert_invalid(lambda d: d["teams"][0]["players"].__setitem__(1, d["teams"][0]["players"][0]))
        self.assert_invalid(lambda d: d["teams"][0]["original_plan"]["assignments"][1].update(slot=0))
        self.assert_invalid(lambda d: d["teams"][0]["original_plan"]["assignments"][1].update(player_id="unknown"))

    def test_goalkeeper_and_role_compatibility(self):
        self.assert_invalid(lambda d: d["teams"][0]["players"][0].update(position="CB", eligible_positions=["CB"]))
        self.assert_invalid(lambda d: d["teams"][0]["players"][1].update(eligible_positions=["CM"], position="CM"))

    def test_counts_period_clock_score_and_status(self):
        for mutate in (lambda d: d["teams"][0]["players"].pop(), lambda d: d.update(period="ET"),
                       lambda d: d.update(minute=46), lambda d: d.update(score=[0, -1]),
                       lambda d: d.update(score=[0, 0]), lambda d: d.update(match_status="in_play"),
                       lambda d: d.update(remaining_minutes=100), lambda d: d.update(minute=True)):
            with self.subTest(mutate=mutate):
                self.assert_invalid(mutate)

    def test_recursive_snapshot_and_opponent_immutability(self):
        s = self.demo.snapshot
        for target, field, value in ((s, "minute", 60), (s.teams[1], "score", 2),
                                      (s.teams[1].original_plan.tactics, "line", 1),
                                      (s.teams[0].players[0], "display_name", "replacement")):
            with self.assertRaises(ValidationError):
                setattr(target, field, value)
        self.assertIsInstance(s.teams, tuple)
        self.assertIsInstance(s.teams[0].players, tuple)
        self.assertIsInstance(s.provenance, tuple)

    def test_optional_statistics_preserve_missing_and_zero(self):
        for stats in ({"shots": None}, {"shots": 0, "quality_sum": 0, "shots_with_quality": 0}):
            data = copy.deepcopy(self.data)
            data["teams"][0]["evidence"] = stats
            snapshot = MatchState.model_validate(data)
            self.assertEqual(snapshot.teams[0].evidence.shots, stats["shots"])
        self.assert_invalid(lambda d: d["teams"][0].update(evidence={"shots": 2, "quality_sum": 3, "shots_with_quality": 2}))
        self.assert_invalid(lambda d: d["teams"][0].update(evidence={"shots": 2, "shots_with_quality": 1}))

    def test_current_formation_never_implicitly_verified(self):
        self.assertIsNone(self.demo.snapshot.teams[0].current_formation)
        self.assert_invalid(lambda d: d["teams"][0].update(current_formation="4-3-3"))
        self.assert_invalid(lambda d: d["teams"][0].update(current_formation="4-3-3", current_formation_status="verified"))

    def test_untrusted_provider_claims_and_future_fields_rejected(self):
        for mutate in (lambda d: d.update(source_type="live"), lambda d: d.update(source_provider="pitchapi"),
                       lambda d: d.update(provider_match_id="real-id"), lambda d: d.update(final_score=[3, 2]),
                       lambda d: d["provenance"][0].update(category="observed")):
            self.assert_invalid(mutate)

    def test_controlled_team_and_instructions(self):
        request = ValidationRequest(snapshot=self.demo.snapshot, controlled_team_id="absent", alternative=self.demo.suggested_alternative)
        self.assertFalse(validate_request(request).valid)
        data = self.demo.suggested_alternative.model_dump(mode="json")
        data["instructions"] = [{"player_id": self.demo.snapshot.teams[0].players[0].player_id, "action": "get_forward"}]
        request = ValidationRequest(snapshot=self.demo.snapshot, controlled_team_id="Aster", alternative=TacticalConfig.model_validate(data))
        self.assertFalse(validate_request(request).valid)

    def test_extra_parameters_and_versions_forbidden(self):
        data = dict(snapshot=self.data, controlled_team_id="Aster", alternative=self.demo.suggested_alternative.model_dump(mode="json"))
        for extra in ({"coefficients": {}}, {"model_version": "legacy"}, {"runs": 10001}, {"seed": True}, {"runs": "2000"}):
            with self.assertRaises(ValidationError):
                SimulationRequest.model_validate({**data, **extra})
