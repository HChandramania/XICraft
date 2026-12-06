"""Read-only provider facts do not bypass checkpoint eligibility."""
import copy
import unittest
import httpx
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.matches import PitchProvider, SnapshotRegistry
from backend.app.provider import PitchClient, ProviderSettings, DataError
from test_provider import fixture


class LiveOverviewTests(unittest.TestCase):
    def provider(self, raw):
        client = PitchClient(ProviderSettings(api_key="fictional-test-only"), transport=httpx.MockTransport(lambda _: httpx.Response(200, json={"data": raw})))
        self.addCleanup(client.close)
        return PitchProvider(client)

    def test_stale_and_unknown_freshness_retain_reported_facts_but_never_snapshot(self):
        for stale in (True, None):
            raw = fixture(); raw["stale"] = stale
            context = self.provider(raw).detail(raw["match_id"])
            self.assertFalse(context.eligible); self.assertIsNone(context.checkpoint)
            self.assertEqual(context.overview.teams[0].name, "Fictional Home")
            self.assertEqual(len(context.overview.teams[0].starting_players), 11)
            with self.assertRaises(DataError): SnapshotRegistry().create(context)

    def test_event_mismatch_can_be_viewed_but_post_snapshot_still_rejects(self):
        raw = fixture(); raw["events"] = [{"type": "goal", "minute": 33, "added": 0, "team_id": "home"}]
        with TestClient(create_app(provider=self.provider(raw))) as api:
            response = api.get('/api/v1/matches/live/m_Ab1234')
            self.assertEqual(response.status_code, 200)
            data = response.json(); self.assertFalse(data["eligible"])
            self.assertIsNotNone(data["overview"]); self.assertIsNone(data["checkpoint"])
            self.assertEqual(api.post('/api/v1/matches/live/m_Ab1234/snapshot', json={}).status_code, 422)

    def test_invalid_or_unconfirmed_starting_players_are_not_fabricated(self):
        for change in ('unconfirmed', 'duplicate', 'missing_name'):
            raw = fixture(); raw['stale'] = True; sheet = raw['lineups']['home']
            if change == 'unconfirmed': sheet['confirmed'] = False
            elif change == 'duplicate': sheet['starters'][1] = copy.deepcopy(sheet['starters'][0])
            else: del sheet['starters'][0]['name']
            context = self.provider(raw).detail(raw['match_id'])
            self.assertEqual(context.overview.teams[0].starting_players, ())
            self.assertEqual(len(context.overview.teams[1].starting_players), 11)

    def test_wrong_identity_or_invalid_score_never_gets_a_preview(self):
        for key, value in (('match_id', 'm_Other1'), ('score_home', True), ('score_home', -1)):
            raw = fixture(); raw['stale'] = True; raw[key] = value
            self.assertIsNone(self.provider(raw).detail('m_Ab1234').overview)

    def test_valid_checkpoint_path_is_unchanged_and_has_no_preview(self):
        context = self.provider(fixture()).detail('m_Ab1234')
        self.assertTrue(context.eligible); self.assertIsNotNone(context.checkpoint)
        self.assertIsNone(context.overview)

    def test_eligibility_can_change_between_page_load_and_snapshot_without_reusing_old_state(self):
        raw = fixture(); now = [0.0]
        provider = self.provider(raw); provider.client.cache.clock = lambda: now[0]
        with TestClient(create_app(provider=provider)) as api:
            self.assertTrue(api.get('/api/v1/matches/live/m_Ab1234').json()['eligible'])
            now[0] = 16; raw['stale'] = True
            rejected = api.post('/api/v1/matches/live/m_Ab1234/snapshot', json={})
            self.assertEqual(rejected.status_code, 422)
            self.assertIn('stale', rejected.json()['error']['message'])
            self.assertEqual(len(api.app.state.registry.entries), 0)
            self.assertFalse(api.get('/api/v1/matches/live/m_Ab1234').json()['eligible'])
            now[0] = 32; raw['stale'] = False
            self.assertTrue(api.get('/api/v1/matches/live/m_Ab1234').json()['eligible'])
            self.assertEqual(api.post('/api/v1/matches/live/m_Ab1234/snapshot', json={}).status_code, 200)
