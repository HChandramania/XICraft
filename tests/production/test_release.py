"""Anonymous public guards, independent of acquisition and numerical logic."""
import asyncio
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.app.api import BodyLimit, create_app
from backend.app.config import Settings
from backend.app.release import ReleaseGuard
from scripts.start_release import listen_port


class ReleaseTests(unittest.TestCase):
    def test_listener_prefers_catalyst_port_and_falls_back_to_port(self):
        self.assertEqual(listen_port({'X_ZOHO_CATALYST_LISTEN_PORT': '9123', 'PORT': '8000'}), 9123)
        self.assertEqual(listen_port({'PORT': '8000'}), 8000)
        with self.assertRaises(ValueError):
            listen_port({'X_ZOHO_CATALYST_LISTEN_PORT': '0'})

    def test_per_client_global_capacity_and_window_reset(self):
        now = [0.0]; settings = Settings(rate_client_per_minute=2, rate_global_per_minute=3, rate_max_clients=2)
        guard = ReleaseGuard(None, settings, False, clock=lambda: now[0])
        self.assertIsNone(guard.permit('a')); self.assertIsNone(guard.permit('a'))
        self.assertIsNotNone(guard.permit('a')); self.assertIsNone(guard.permit('b'))
        self.assertIsNotNone(guard.permit('c')); now[0] = 60
        self.assertIsNone(guard.permit('c')); self.assertEqual(len(guard.clients), 1)
        guard = ReleaseGuard(None, Settings(rate_max_clients=1), False)
        self.assertIsNone(guard.permit('a')); self.assertIsNotNone(guard.permit('b'))

    def test_http429_cors_retry_after_and_no_forwarded_header_bypass(self):
        settings = Settings(rate_client_per_minute=1, rate_global_per_minute=2, cors_origins=('https://release.example',))
        with TestClient(create_app(settings)) as api:
            first = api.post('/api/v1/simulations/validate', json={})
            self.assertEqual(first.status_code, 422)
            response = api.post('/api/v1/simulations/validate', json={}, headers={'Origin': 'https://release.example', 'X-Forwarded-For': 'new-client'})
            self.assertEqual(response.status_code, 429)
            self.assertIn('Retry-After', response.headers['access-control-expose-headers'])
            self.assertEqual(response.headers['access-control-allow-origin'], 'https://release.example')
            self.assertGreater(int(response.headers['retry-after']), 0)
            self.assertEqual(api.get('/health').status_code, 200)

    def test_public_release_hides_historical_and_blocks_uncleared_live_without_acquisition(self):
        with patch.dict('os.environ', {'PITCHAPI_PUBLIC_USE_CONFIRMED': 'false'}):
            app = create_app(Settings(public_release=True))
            with patch.object(app.state.provider, 'detail', side_effect=AssertionError('must not acquire')):
                with TestClient(app) as api:
                    self.assertFalse(api.get('/api/v1/matches/live').json()['provider_available'])
                    self.assertEqual(api.get('/api/v1/matches/live/m_Ab1234').status_code, 503)
                    self.assertEqual(api.post('/api/v1/matches/live/m_Ab1234/snapshot', json={}).status_code, 503)
                    self.assertEqual(api.get('/api/v1/matches/historical').json()['scenarios'], [])
                    self.assertEqual(api.get('/api/v1/matches/historical/private').status_code, 404)
                    self.assertEqual(api.get('/api/v1/demo/scenarios').status_code, 200)

    def test_cors_rejects_paths_credentials_and_insecure_public_origins(self):
        for origin in ('https://example.test/path', 'https://u:p@example.test', '*'):
            with self.assertRaises(ValueError): Settings(cors_origins=(origin,))
        with self.assertRaises(ValueError): Settings(public_release=True, cors_origins=('http://example.test',))

    def test_slow_request_body_returns408_before_application(self):
        async def run():
            async def receive(): return {'type': 'http.request', 'body': b''}
            sent = []
            async def send(message): sent.append(message)
            async def never(*_): raise AssertionError('application must not run')
            async def timeout(*args, **kwargs):
                args[0].close()
                raise TimeoutError
            with patch('backend.app.api.asyncio.wait_for', side_effect=timeout):
                await BodyLimit(never, 1024)({'type': 'http'}, receive, send)
            self.assertEqual(sent[0]['status'], 408)
        asyncio.run(run())
