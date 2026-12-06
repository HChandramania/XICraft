"""Accept only changes whose endpoint lineup and nominal slots commute."""
import copy
from itertools import permutations
import unittest

import httpx
from backend.app.matches import PitchProvider
from backend.app.provider import PitchClient, ProviderSettings
from backend.app.normalization import historical_checkpoint
from test_provider import fixture, history, NOW


def substitute(team, outgoing, incoming, minute=20):
    return {"type": "substitution", "minute": minute, "added": 0, "team_id": team,
            "player_out": {"player_id": outgoing}, "player_in": {"player_id": incoming}}


def source():
    raw = fixture()
    raw["lineups"]["home"]["subs"].append({"player_id": "home-bench-2", "name": "Fictional substitute 2", "position_id": 2})
    return raw


def current(raw, team, outgoing, incoming=None):
    raw["on_pitch"][team] = [p for p in raw["on_pitch"][team] if p["player_id"] != outgoing]
    if incoming:
        player = next(p for p in raw["lineups"][team]["subs"] if p["player_id"] == incoming)
        raw["on_pitch"][team].append({**player, "status": "on_pitch"})


class SimultaneousChangesTests(unittest.TestCase):
    def detail(self, raw):
        client = PitchClient(ProviderSettings(api_key="fictional-test-only"),
                             transport=httpx.MockTransport(lambda _: httpx.Response(200, json={"data": raw})))
        try:
            return PitchProvider(client).detail("m_Ab1234")
        finally:
            client.close()

    def test_independent_same_minute_changes_have_identical_snapshot_in_every_order(self):
        raw = source()
        events = [substitute("home", "home-5", "home-bench"),
                  substitute("home", "home-6", "home-bench-2"),
                  substitute("away", "away-5", "away-bench")]
        current(raw, "home", "home-5", "home-bench")
        current(raw, "home", "home-6", "home-bench-2")
        current(raw, "away", "away-5", "away-bench")
        snapshots = []
        for order in permutations(events):
            value = copy.deepcopy(raw); value["events"] = list(order)
            result = self.detail(value)
            self.assertTrue(result.eligible, result.eligibility_reason)
            snapshots.append(result.checkpoint.model_dump(mode="json", exclude={"retrieved_at_utc"}))
            self.assertTrue(any("chronology is not inferred" in s for s in result.checkpoint.assumptions))
        self.assertTrue(all(s == snapshots[0] for s in snapshots))

    def test_shared_incoming_player_and_dependency_chain_still_reject_in_any_order(self):
        for events in (
            [substitute("home", "home-5", "home-bench"), substitute("home", "home-6", "home-bench")],
            [substitute("home", "home-5", "home-bench"), substitute("home", "home-bench", "home-bench-2")],
            [substitute("home", "home-5", "home-bench"), {"type": "red_card", "minute": 20, "added": 0, "team_id": "home", "player": {"player_id": "home-bench"}}],
        ):
            for order in permutations(events):
                raw = source(); raw["events"] = list(order)
                result = self.detail(raw)
                self.assertFalse(result.eligible)
                self.assertEqual(result.eligibility_code, "MATCH_CONTEXT_INCONSISTENT")

    def test_same_minute_opposing_changes_do_not_hide_earlier_dismissal(self):
        raw = source(); raw["clock"].update(period="2H", minute=73, elapsed_seconds=4439)
        raw["events"] = [substitute("home", "home-5", "home-bench", 22),
                         {"type": "second_yellow", "minute": 45, "added": 7, "team_id": "home", "player": {"player_id": "home-bench"}, "player_out": None, "player_in": None},
                         substitute("home", "home-6", "home-bench-2", 63), substitute("away", "away-5", "away-bench", 63)]
        current(raw, "home", "home-5")
        current(raw, "home", "home-6", "home-bench-2")
        current(raw, "away", "away-5", "away-bench")
        result = self.detail(raw)
        self.assertFalse(result.eligible)
        self.assertEqual(result.eligibility_code, "UNSUPPORTED_PLAYER_COUNT")
        self.assertIn("10 home and 11 away", result.eligibility_reason)

    def test_current_xi_disagreement_still_rejects_independent_batch(self):
        raw = source(); raw["events"] = [substitute("home", "home-5", "home-bench"), substitute("away", "away-5", "away-bench")]
        result = self.detail(raw)
        self.assertFalse(result.eligible)
        self.assertIn("Source current XI disagrees", result.eligibility_reason)

    def test_unsorted_distinct_minutes_are_not_reordered_to_force_acceptance(self):
        raw = source(); raw["events"] = [substitute("home", "home-5", "home-bench", 21), substitute("away", "away-5", "away-bench", 20)]
        result = self.detail(raw)
        self.assertFalse(result.eligible)
        self.assertEqual(result.eligibility_reason, "Player incident order is unsupported")

    def test_historical_disjoint_prefix_changes_commute_and_future_changes_stay_excluded(self):
        match, lineups, events, stats, shots = history()
        events["events"].insert(1, {"event_type": "substitution", "minute": 11, "minute_added": 0, "period": "FirstHalf",
                                  "team_id": "away", "player": {"id": "away-5"}, "sub_in_player": {"id": "away-bench"}})
        first = historical_checkpoint(match, lineups, events, stats, shots, NOW)
        changed = copy.deepcopy(events)
        changed["events"][:2] = reversed(changed["events"][:2])
        changed["events"].append({"event_type": "substitution", "minute": 11, "minute_added": 0, "period": "SecondHalf",
                                   "team_id": "away", "player": {"id": "away-bench"}, "sub_in_player": {"id": "future-marker"}})
        self.assertEqual(first, historical_checkpoint(match, lineups, changed, stats, shots, NOW))
