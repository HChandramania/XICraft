"""Bounded PitchAPI transport and shared single-flight cache. No raw payload logging."""
from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass, field
from datetime import datetime, timezone
import copy
import os
from pathlib import Path
import re
import threading
import time
from typing import Callable, Protocol
from urllib.parse import urlsplit

import httpx


class DataError(Exception):
    def __init__(self, code: str, message: str, status: int = 503):
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def credential() -> str:
    if "PITCHAPI_API_KEY" in os.environ:
        return os.environ["PITCHAPI_API_KEY"]
    path = Path(".env")
    if path.is_file():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            name, sep, value = line.partition("=")
            if sep and name.strip() == "PITCHAPI_API_KEY":
                return value.strip().strip("\"'")
    return ""


@dataclass(frozen=True)
class ProviderSettings:
    base_url: str = "https://api.pitchapi.dev/v1"
    enabled: bool = True
    request_limit: int = 30
    retries: int = 1
    discovery_ttl: float = 45
    detail_ttl: float = 15
    cache_size: int = 64
    snapshot_size: int = 128
    snapshot_ttl: float = 7200
    candidate_limit: int = 5
    bundle_directory: str = "data/unapproved/phase2"
    api_key: str = field(default="", repr=False)

    def __post_init__(self):
        url = urlsplit(self.base_url)
        if url.scheme != "https" or not url.hostname or url.username or url.password or url.query or url.fragment:
            raise ValueError("Provider base URL must be an HTTPS origin/path without credentials")
        if not (1 <= self.request_limit <= 30 and 0 <= self.retries <= 2
                and 1 <= self.cache_size <= 256 and 1 <= self.snapshot_size <= 1024
                and 10 <= self.discovery_ttl <= 300 and 10 <= self.detail_ttl <= 60
                and 60 <= self.snapshot_ttl <= 86400 and 1 <= self.candidate_limit <= 10):
            raise ValueError("Provider resource settings outside supported bounds")

    @classmethod
    def from_env(cls):
        return cls(base_url=os.getenv("PITCHAPI_BASE_URL", cls.base_url),
                   enabled=os.getenv("PITCHAPI_ENABLED", "true").lower() == "true",
                   api_key=credential(),
                   request_limit=int(os.getenv("PITCHAPI_REQUEST_LIMIT", "30")),
                   discovery_ttl=float(os.getenv("PITCHAPI_DISCOVERY_TTL", "45")),
                   detail_ttl=float(os.getenv("PITCHAPI_DETAIL_TTL", "15")),
                   snapshot_size=int(os.getenv("XICRAFT_SNAPSHOT_SIZE", "128")),
                   snapshot_ttl=float(os.getenv("XICRAFT_SNAPSHOT_TTL", "7200")),
                   bundle_directory=os.getenv("XICRAFT_REPLAY_DIRECTORY", cls.bundle_directory))


@dataclass(frozen=True)
class Acquisition:
    data: dict
    retrieved_at: datetime
    cache_age_seconds: float = 0
    stale: bool = False


class SharedCache:
    """One lock serializes misses (including distinct keys); bounded and failure-safe.

    This deliberately small MVP trades parallel cold acquisitions for deduplication.
    Returned copies prevent consumers from mutating cached provider dictionaries.
    """
    def __init__(self, size: int, clock: Callable[[], float] = time.monotonic):
        self.size, self.clock = size, clock
        self.entries: OrderedDict[str, tuple[float, Acquisition]] = OrderedDict()
        self.lock = threading.RLock()

    def get(self, key: str, ttl: float, load: Callable[[], Acquisition], *, stale_seconds: float = 0) -> Acquisition:
        with self.lock:
            entry = self.entries.get(key)
            now = self.clock()
            if entry and now - entry[0] < ttl:
                self.entries.move_to_end(key)
                return Acquisition(copy.deepcopy(entry[1].data), entry[1].retrieved_at, now - entry[0])
            try:
                result = load()
            except DataError as exc:
                if (entry and now - entry[0] < ttl + stale_seconds
                        and exc.code == "PROVIDER_UNAVAILABLE"):
                    return Acquisition(copy.deepcopy(entry[1].data), entry[1].retrieved_at, now - entry[0], True)
                raise
            self.entries[key] = (self.clock(), copy.deepcopy(result))
            self.entries.move_to_end(key)
            while len(self.entries) > self.size:
                self.entries.popitem(last=False)
            return result


class PitchClient:
    def __init__(self, settings: ProviderSettings, *, transport=None, sleep=time.sleep, before_attempt=None):
        self.settings, self.sleep = settings, sleep
        self.before_attempt = before_attempt
        self.cache = SharedCache(settings.cache_size)
        self.lock = threading.Lock()
        self.requests = self.failures = self.retries = 0
        self.quota: dict[str, str] = {}
        self.timings: list[float] = []
        self.http = httpx.Client(base_url=settings.base_url.rstrip("/") + "/",
                                 timeout=httpx.Timeout(10, connect=5), follow_redirects=False,
                                 transport=transport, trust_env=False)

    def close(self):
        self.http.close()

    def get(self, path: str, ttl: float = 15) -> Acquisition:
        if not re.fullmatch(r"/date/\d{4}-\d{2}-\d{2}\?status=(all|played)|/matches/m_[A-Za-z0-9]{6}(/(live|lineups|events|stats|shots))?", path):
            raise DataError("MATCH_NOT_FOUND", "Unsupported provider match identifier or route", 404)
        return self.cache.get(path, ttl, lambda: self._request(path))

    def _request(self, path: str) -> Acquisition:
        if not self.settings.enabled or not self.settings.api_key:
            raise DataError("PROVIDER_UNAVAILABLE", "PitchAPI is disabled or credentials are unavailable")
        for attempt in range(self.settings.retries + 1):
            with self.lock:
                if self.requests >= self.settings.request_limit:
                    raise DataError("PROVIDER_UNAVAILABLE", "Configured provider request budget is exhausted")
                if self.before_attempt:
                    self.before_attempt(path, attempt)
                self.requests += 1
                self.retries += int(attempt > 0)
            started = time.perf_counter()
            retry_delay = .2
            try:
                # Stream and cap actual decoded bytes before parsing; never follow redirects.
                with self.http.stream("GET", path.lstrip("/"), headers={"X-API-KEY": self.settings.api_key,
                        "Accept": "application/json", "User-Agent": "XICraft/0.2"}) as response:
                    with self.lock:
                        self.quota.update({k: v for k, v in response.headers.items()
                                           if k in ("x-quota-limit", "x-quota-remaining", "x-quota-reset")})
                    status = response.status_code
                    if status in (401, 403):
                        raise DataError("PROVIDER_AUTHENTICATION_FAILED", "Provider credentials or plan do not permit this request")
                    if status == 404:
                        raise DataError("MATCH_NOT_FOUND", "Provider match not found", 404)
                    if status == 429:
                        # Do not hold a request thread for an unbounded Retry-After.
                        raise DataError("PROVIDER_RATE_LIMITED", "Provider allowance exhausted; retry later", 429)
                    if status != 200:
                        raise DataError("PROVIDER_UNAVAILABLE" if status >= 500 else "PROVIDER_INVALID_RESPONSE",
                                        "Provider could not supply match data")
                    payload = bytearray()
                    for chunk in response.iter_bytes():
                        payload.extend(chunk)
                        if len(payload) > 2_000_000:
                            raise DataError("PROVIDER_INVALID_RESPONSE", "Provider response exceeds the supported size")
                    if self.settings.api_key.encode() in payload:
                        raise DataError("PROVIDER_INVALID_RESPONSE", "Provider response failed credential redaction checks")
                    try:
                        import json
                        body = json.loads(payload)
                    except (ValueError, UnicodeError):
                        raise DataError("PROVIDER_INVALID_RESPONSE", "Provider returned invalid JSON") from None
                    if not isinstance(body, dict) or not isinstance(body.get("data"), dict):
                        raise DataError("PROVIDER_INVALID_RESPONSE", "Provider response schema is unsupported")
                    return Acquisition(body["data"], utcnow())
            except httpx.RequestError:
                failure = DataError("PROVIDER_UNAVAILABLE", "Provider network request failed or timed out")
            except DataError as exc:
                failure = exc
            finally:
                with self.lock:
                    self.timings.append(time.perf_counter() - started)
                    self.timings[:] = self.timings[-30:]
            with self.lock:
                self.failures += 1
            if failure.code != "PROVIDER_UNAVAILABLE" or attempt == self.settings.retries:
                raise failure
            self.sleep(retry_delay)
        raise AssertionError("Unreachable retry state")


class MatchProvider(Protocol):
    def discover(self) -> dict: ...
    def detail(self, match_id: str): ...
