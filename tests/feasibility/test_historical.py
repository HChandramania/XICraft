"""Local-provider checks skip without ignored research files; remaining inputs are synthetic."""

import copy
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts" / "feasibility"))
from inspect_historical import LOCAL, MATCHES, checkpoint_view


class HistoricalProviderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not (LOCAL / "106.json").exists():
            raise unittest.SkipTest("Ignored permitted research files unavailable; no network in tests")
        cls.metadata = json.loads((LOCAL / "106.json").read_text(encoding="utf-8"))

    def load(self, mid):
        events_path = LOCAL / f"{mid}-events.json"
        if not events_path.exists():
            self.skipTest(f"Local research fixture {mid} unavailable")
        row = next(row for row in self.metadata if row["match_id"] == mid)
        return row, json.loads(events_path.read_text(encoding="utf-8"))

    def test_three_actual_checkpoint_lineups(self):
        for mid in MATCHES:
            with self.subTest(match_id=mid):
                row, events = self.load(mid)
                view, summary = checkpoint_view(row, events)
                self.assertEqual(summary["starting_counts"], [11, 11])
                self.assertEqual(summary["on_pitch_counts"], [11, 11])
                self.assertEqual(len(view["teams"]), 2)
                self.assertEqual(summary["dismissals"], 0)
                self.assertEqual(len(view["snapshot_hash"]), 64)

    def test_actual_suffix_final_metadata_and_related_ids_do_not_leak(self):
        for mid in MATCHES:
            with self.subTest(match_id=mid):
                row, events = self.load(mid)
                expected = checkpoint_view(row, events)[0]
                altered = copy.deepcopy(events)
                for event in altered:
                    if event["period"] > 1:
                        event.clear()
                        event.update(period=2, injected="future", home_score=999)
                    else:
                        event["related_events"] = ["FUTURE_EVENT"]
                        event["post_match_rating"] = 999
                changed_row = {**row, "home_score": 999, "away_score": 888,
                               "match_status": "poisoned", "last_updated": "future"}
                self.assertEqual(checkpoint_view(changed_row, altered)[0], expected)
                self.assertNotIn("FUTURE_EVENT", json.dumps(expected))
                self.assertNotIn("post_match_rating", json.dumps(expected))

    def test_primary_contains_full_added_time_and_no_second_half(self):
        row, events = self.load(3857284)
        view, summary = checkpoint_view(row, events)
        self.assertGreater(summary["cutoff_period_elapsed_ms"], 45 * 60 * 1000)
        self.assertTrue(all(e["period"] == 1 for e in view["evidence"]))
        self.assertEqual(summary["checkpoint_score"], [1, 0])
        self.assertEqual([s["shots"] for s in summary["stats"]], [14, 1])

    def test_missing_halftime_end_rejected(self):
        row, events = self.load(3857284)
        events = [e for e in events if e["type"]["name"] != "Half End"]
        with self.assertRaises(ValueError):
            checkpoint_view(row, events)


class SyntheticScoreTests(unittest.TestCase):
    def test_own_goal_mirror_counted_once(self):
        # Entire match below is SYNTHETIC, deliberately not real provider evidence.
        row = {"match_id": "synthetic", "competition": {"competition_id": "s", "competition_name": "Synthetic"},
               "home_team": {"home_team_id": 1, "home_team_name": "Synthetic Home"},
               "away_team": {"away_team_id": 2, "away_team_name": "Synthetic Away"},
               "match_date": "2000-01-01", "kick_off": "12:00:00"}
        events = []
        for team in (1, 2):
            events.append({"id": f"start{team}", "index": team, "period": 1,
                           "timestamp": "00:00:00.000", "type": {"name": "Starting XI"},
                           "team": {"id": team}, "tactics": {"formation": 433, "lineup": [
                               {"player": {"id": team * 100 + i},
                                "position": {"name": "Goalkeeper" if i == 0 else "Synthetic Role"}}
                               for i in range(11)]}})
        for index, team, kind in [(3, 1, "Own Goal Against"), (4, 2, "Own Goal For"), (5, 1, "Half End")]:
            events.append({"id": str(index), "index": index, "period": 1,
                           "timestamp": "00:46:00.000", "team": {"id": team}, "type": {"name": kind}})
        self.assertEqual(checkpoint_view(row, events)[1]["checkpoint_score"], [0, 1])


if __name__ == "__main__":
    unittest.main()
