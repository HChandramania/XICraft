"""All inputs in this file are SYNTHETIC, not provider observations."""

import copy
from dataclasses import FrozenInstanceError
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from checkpoint import Boundary, Incident, prefix_projection, reconstruct


class ReconstructionTests(unittest.TestCase):
    def setUp(self):
        self.starters = {"home": [f"h{i}" for i in range(11)],
                         "away": [f"a{i}" for i in range(11)]}
        self.cutoff = Boundary(1, 3_000_000, 999)

    def sub(self, n=1, out="h1", incoming="h12", period=1, time=600_000):
        return Incident(f"sub{n}", Boundary(period, time, n), "substitution", "home", out, incoming)

    def test_no_substitutions(self):
        self.assertTrue(reconstruct(self.starters, [], self.cutoff).eligible_11v11)

    def test_one_substitution(self):
        state = reconstruct(self.starters, [self.sub()], self.cutoff)
        self.assertIn("h12", dict(state.on_pitch)["home"])
        self.assertNotIn("h1", dict(state.on_pitch)["home"])
        self.assertEqual(state.substituted_out, ("h1",))

    def test_multiple_substitutions_sorted(self):
        events = [self.sub(2, "h12", "h13", time=1_000_000), self.sub()]
        self.assertIn("h13", dict(reconstruct(self.starters, events, self.cutoff).on_pitch)["home"])

    def test_duplicate_is_idempotent(self):
        self.assertEqual(reconstruct(self.starters, [self.sub()], self.cutoff),
                         reconstruct(self.starters, [self.sub(), self.sub()], self.cutoff))

    def test_conflicting_duplicate_rejected(self):
        with self.assertRaises(ValueError):
            reconstruct(self.starters, [self.sub(), self.sub(incoming="h13")], self.cutoff)

    def test_red_card_excluded_from_11v11(self):
        event = Incident("red", Boundary(1, 600_000, 1), "dismissal", "home", "h1")
        state = reconstruct(self.starters, [event], self.cutoff)
        self.assertFalse(state.eligible_11v11)
        self.assertEqual(state.dismissed, ("h1",))

    def test_missing_identifier(self):
        with self.assertRaises(ValueError):
            reconstruct(self.starters, [self.sub(incoming=None)], self.cutoff)

    def test_invalid_substitution(self):
        for event in [self.sub(out="missing"), self.sub(incoming="a1"), self.sub(incoming="h1")]:
            with self.subTest(event=event), self.assertRaises(ValueError):
                reconstruct(self.starters, [event], self.cutoff)

    def test_event_after_checkpoint_ignored(self):
        self.assertEqual(reconstruct(self.starters, [], self.cutoff),
                         reconstruct(self.starters, [self.sub(period=2)], self.cutoff))

    def test_missing_order_rejected(self):
        with self.assertRaises(ValueError):
            Boundary(1, 10, None)

    def test_ambiguous_order_rejected(self):
        event = Incident("different", self.sub().boundary, "dismissal", "home", "h2")
        with self.assertRaises(ValueError):
            reconstruct(self.starters, [self.sub(), event], self.cutoff)

    def test_reentry_rejected(self):
        with self.assertRaises(ValueError):
            reconstruct(self.starters, [self.sub(), self.sub(2, "h12", "h1", time=700_000)], self.cutoff)

    def test_invalid_starting_count(self):
        self.starters["home"].pop()
        with self.assertRaises(ValueError):
            reconstruct(self.starters, [], self.cutoff)

    def test_impossible_count(self):
        events = [Incident(str(i), Boundary(1, i, i), "dismissal", "home", f"h{i}") for i in range(5)]
        with self.assertRaises(ValueError):
            reconstruct(self.starters, events, self.cutoff)

    def test_snapshot_detached_and_frozen(self):
        state = reconstruct(self.starters, [], self.cutoff)
        self.starters["home"].clear()
        self.assertEqual(len(dict(state.on_pitch)["home"]), 11)
        with self.assertRaises(FrozenInstanceError):
            state.dismissed = ("h1",)

    def test_stoppage_and_second_half_boundary(self):
        event = self.sub(time=2_900_000)  # period-one added time remains period one.
        self.assertEqual(len(reconstruct(self.starters, [event], self.cutoff).applied_event_ids), 1)
        self.assertEqual(len(reconstruct(self.starters, [event], Boundary(1, 2_700_000, 999)).applied_event_ids), 0)


class LeakageTests(unittest.TestCase):
    def test_suffix_mutation_cannot_change_prefix_hash_or_payload(self):
        prefix = {"id": "p1", "period": 1, "elapsed_ms": 2_800_000, "sequence": 1,
                  "kind": "shot", "team_id": "home", "final_score": "MUST_NOT_PASS"}
        suffix = {**prefix, "id": "future", "period": 2, "sequence": 2}
        original = [prefix, suffix]
        mutated = copy.deepcopy(original)
        mutated[1].update(kind="goal", team_id="away", final_score="changed")
        cutoff = Boundary(1, 3_000_000, 999)
        self.assertEqual(prefix_projection(original, cutoff), prefix_projection(mutated, cutoff))
        self.assertNotIn("final_score", prefix_projection(original, cutoff)[0])


if __name__ == "__main__":
    unittest.main()
