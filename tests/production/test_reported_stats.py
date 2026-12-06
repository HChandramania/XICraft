"""Provider display statistics remain separate from numerical inputs."""
import copy
import unittest
import httpx
from backend.app.matches import PitchProvider
from backend.app.provider import PitchClient, ProviderSettings
from backend.app.reported_stats import reported_statistics
from test_provider import fixture


def rows():
    return [{"key": key, "home": home, "away": away} for key, home, away in
            (("BallPossesion", "69", "31"), ("total_shots", "16", "5"),
             ("ShotsOnTarget", "3", "0"), ("expected_goals", "1.07", "1.02"))]


class ReportedStatsTests(unittest.TestCase):
    def detail(self, raw):
        client = PitchClient(ProviderSettings(api_key="fictional-only"), transport=httpx.MockTransport(lambda _: httpx.Response(200, json={"data": raw})))
        try: return PitchProvider(client).detail('m_Ab1234')
        finally: client.close()

    def test_observed_keys_and_zero_are_preserved(self):
        stats = reported_statistics(rows())
        self.assertEqual(stats.possession.home, 69)
        self.assertEqual(stats.shots.away, 5)
        self.assertEqual(stats.shots_on_target.away, 0)
        self.assertEqual(stats.xg.home, 1.07)

    def test_missing_partial_conflicting_and_duplicate_values(self):
        for raw in (None, {}, [], [None, 'invalid', {'key': 'unknown', 'home': 2}]):
            self.assertIsNone(reported_statistics(raw).xg.home)
        raw = [{'key': 'expected_goals', 'home': '0', 'away': None}]
        self.assertEqual(reported_statistics(raw * 2).xg.home, 0)
        self.assertIsNone(reported_statistics(raw).xg.away)
        raw.append({'key': 'expected_goals', 'home': '1', 'away': '2'})
        self.assertIsNone(reported_statistics(raw).xg.home)
        self.assertIsNone(reported_statistics(raw).xg.away)

    def test_invalid_values_are_omitted_independently(self):
        for key, values in {'expected_goals': [True, '-1', 'NaN', float('inf'), '3%', {}, '201'],
                            'ShotsOnTarget': ['1.5', -1, False, 2001], 'BallPossesion': [101, -1]}.items():
            for value in values:
                stats = reported_statistics([{'key': key, 'home': value, 'away': '0'}])
                pair = {'expected_goals': stats.xg, 'ShotsOnTarget': stats.shots_on_target, 'BallPossesion': stats.possession}[key]
                self.assertIsNone(pair.home, (key, value)); self.assertEqual(pair.away, 0)

    def test_each_live_match_and_rejected_context_receive_their_own_stats(self):
        for stale in (False, True):
            raw = fixture(); raw['stale'] = stale; raw['stats'] = rows()
            context = self.detail(raw)
            self.assertEqual(context.reported_stats.xg.home, 1.07)
            self.assertEqual(context.eligible, not stale)
            other = copy.deepcopy(raw); other['stats'][3]['home'] = '2.5'
            self.assertEqual(self.detail(other).reported_stats.xg.home, 2.5)
            self.assertEqual(context.reported_stats.xg.home, 1.07)

    def test_display_only_stat_changes_do_not_change_checkpoint_or_model_quality(self):
        raw = fixture(); original = self.detail(raw).checkpoint
        raw['stats'].extend(rows()[0:1] + rows()[2:])
        changed = self.detail(raw).checkpoint
        self.assertEqual(original.model_dump(exclude={'retrieved_at_utc'}), changed.model_dump(exclude={'retrieved_at_utc'}))
        self.assertIsNone(changed.teams[0].evidence.quality_sum)

    def test_wrong_match_identity_does_not_expose_statistics(self):
        raw = fixture(); raw['match_id'] = 'm_Other1'; raw['stats'] = rows()
        self.assertIsNone(self.detail(raw).reported_stats)
