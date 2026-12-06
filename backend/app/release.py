"""Single-process public resource limits. Never trust arbitrary forwarding headers."""
import threading
import time
from starlette.responses import JSONResponse


class ReleaseGuard:
    def __init__(self, app, settings, live_enabled, clock=time.monotonic):
        self.app, self.settings, self.live_enabled, self.clock = app, settings, live_enabled, clock
        self.lock = threading.Lock()
        self.window = clock()
        self.total = 0
        self.clients = {}

    def permit(self, client):
        with self.lock:
            now = self.clock()
            if now - self.window >= 60:
                self.window, self.total, self.clients = now, 0, {}
            retry = max(1, int(60 - (now - self.window)) + 1)
            count = self.clients.get(client, 0)
            if (self.total >= self.settings.rate_global_per_minute or count >= self.settings.rate_client_per_minute
                    or (client not in self.clients and len(self.clients) >= self.settings.rate_max_clients)):
                return retry
            self.total += 1
            self.clients[client] = count + 1
            return None

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or scope['method'] == 'OPTIONS':
            return await self.app(scope, receive, send)
        path = scope['path']
        if self.settings.public_release:
            if path == '/api/v1/matches/historical':
                return await JSONResponse({'status': 'HISTORICAL_BUNDLE_UNAVAILABLE', 'scenarios': [], 'errors': [],
                    'synthetic_fallback': '/api/v1/demo/scenarios'})(scope, receive, send)
            if path.startswith('/api/v1/matches/historical/'):
                return await self.failure(404, 'feature_deferred', 'Historical replay is deferred for this release.')(scope, receive, send)
            if path.startswith('/api/v1/matches/live') and not self.live_enabled:
                if path == '/api/v1/matches/live':
                    return await JSONResponse({'status': 'PROVIDER_UNAVAILABLE', 'provider_available': False, 'partial': True,
                        'cache_stale': False, 'fixtures': [], 'message': 'Live data is disabled for this public release pending publication clearance.'})(scope, receive, send)
                return await self.failure(503, 'PROVIDER_UNAVAILABLE', 'Live data is disabled for this public release.')(scope, receive, send)
        expensive = (path.startswith('/api/v1/simulations') or path.startswith('/api/v1/matches/live')
                     or path in ('/api/v1/ai/diagnose', '/api/v1/ai/explain'))
        if expensive:
            client = (scope.get('client') or ('unknown', 0))[0]
            retry = self.permit(client)
            if retry:
                return await self.failure(429, 'rate_limited', 'Too many requests. Wait a minute before trying again.',
                                          {'Retry-After': str(retry)})(scope, receive, send)
        return await self.app(scope, receive, send)

    @staticmethod
    def failure(status, code, message, headers=None):
        return JSONResponse({'error': {'code': code, 'message': message, 'details': []}}, status_code=status, headers=headers)
