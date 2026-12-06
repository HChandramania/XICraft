"""Provider orchestration, local replay validation and bounded immutable snapshots."""
from __future__ import annotations

from collections import OrderedDict
from datetime import datetime, timedelta
import hashlib
import json
from pathlib import Path
import threading
import time
import uuid

from pydantic import Field, ValidationError, StrictInt
from .domain import FrozenModel, ProviderMatchState, Text, Score
from .normalization import VERSION, historical_checkpoint, normalize, normalize_clock
from .provider import Acquisition, DataError, PitchClient, ProviderSettings, SharedCache, utcnow
from .reported_stats import ReportedStatistics, reported_statistics


class ReportedPlayer(FrozenModel):
    player_id: Text
    name: Text


class ReportedTeam(FrozenModel):
    team_id: Text
    name: Text
    starting_players: tuple[ReportedPlayer, ...] = Field(default=(), max_length=11)


class LiveOverview(FrozenModel):
    """Reported display facts only; never an eligible simulation checkpoint."""
    teams: tuple[ReportedTeam, ReportedTeam]
    score: tuple[Score, Score]
    minute: StrictInt = Field(ge=0, le=120)
    clock_display: Text


def live_overview(data: dict) -> LiveOverview | None:
    try:
        teams = []
        for side in ("home", "away"):
            identity = data[side + "_team"]
            players = ()
            sheet = (data.get("lineups") or {}).get(side)
            if isinstance(sheet, dict) and sheet.get("confirmed") is True:
                try:
                    players = tuple(ReportedPlayer(player_id=p["player_id"], name=p["name"]) for p in sheet["starters"])
                    if len(players) != 11 or len({p.player_id for p in players}) != 11:
                        players = ()
                except (KeyError, TypeError, ValidationError):
                    players = ()
            teams.append(ReportedTeam(team_id=identity["id"], name=identity["name"], starting_players=players))
        if teams[0].team_id == teams[1].team_id:
            return None
        return LiveOverview(teams=tuple(teams), score=(data["score_home"], data["score_away"]),
                            minute=data["clock"]["minute"], clock_display=data["clock"]["display"])
    except (KeyError, TypeError, AttributeError, ValidationError):
        return None


class MatchContext(FrozenModel):
    match_id: str
    eligible: bool
    eligibility_code: str | None = None
    eligibility_reason: str | None = None
    checkpoint: ProviderMatchState | None = None
    overview: LiveOverview | None = None
    reported_stats: ReportedStatistics | None = None
    retrieved_at_utc: datetime
    cache_age_seconds: float = 0
    provider_fetched_at: datetime | None = None
    provider_age_seconds: int | None = None
    provider_stale: bool | None = None
    source_updated_at_utc: None = None
    raw_clock: str | None = None
    consistency: str = "Single provider document; provider atomicity and upstream freshness are not independently guaranteed."


class StoredSnapshot(FrozenModel):
    snapshot_id: str
    checkpoint: ProviderMatchState
    context: MatchContext
    created_at_utc: datetime
    expires_at_utc: datetime
    content_hash: str
    normalizer_version: str = VERSION


def digest(value: dict) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False,
                                     allow_nan=False).encode()).hexdigest()


class SnapshotRegistry:
    def __init__(self, size=128, ttl=7200, clock=time.monotonic):
        if size < 1 or ttl <= 0:
            raise ValueError("Invalid snapshot bounds")
        self.size, self.ttl, self.clock = size, ttl, clock
        self.entries: OrderedDict[str, tuple[float, StoredSnapshot]] = OrderedDict()
        self.expired: OrderedDict[str, None] = OrderedDict()
        self.lock = threading.Lock()

    def _prune(self):
        for sid, (created, _) in list(self.entries.items()):
            if self.clock() - created >= self.ttl:
                del self.entries[sid]
                self.expired[sid] = None
        while len(self.expired) > self.size:
            self.expired.popitem(last=False)

    def create(self, context: MatchContext) -> StoredSnapshot:
        if not context.eligible or context.checkpoint is None:
            raise DataError(context.eligibility_code or "MATCH_NOT_ELIGIBLE",
                            context.eligibility_reason or "Match cannot support intervention", 422)
        with self.lock:
            self._prune()
            sid = "snapshot-" + uuid.uuid4().hex
            # Revalidate complete state; do not use unchecked model_copy for external data.
            state = ProviderMatchState.model_validate({**context.checkpoint.model_dump(), "snapshot_id": sid})
            created = utcnow()
            result = StoredSnapshot(snapshot_id=sid, checkpoint=state,
                context=context.model_copy(update={"checkpoint": state}), created_at_utc=created,
                expires_at_utc=created+timedelta(seconds=self.ttl), content_hash=digest(state.model_dump(mode="json")))
            self.entries[sid] = (self.clock(), result)
            while len(self.entries) > self.size:
                self.entries.popitem(last=False)
            return result

    def get(self, sid: str) -> StoredSnapshot:
        with self.lock:
            self._prune()
            if sid in self.expired:
                raise DataError("SNAPSHOT_EXPIRED", "Snapshot expired; create a new intervention", 410)
            if sid not in self.entries:
                raise DataError("SNAPSHOT_NOT_FOUND", "Snapshot is missing or was evicted; create a new intervention", 404)
            return self.entries[sid][1]


class PitchProvider:
    def __init__(self, client: PitchClient):
        self.client = client
        self.settings = client.settings
        self.discovery_cache = SharedCache(1)

    def detail(self, match_id: str) -> MatchContext:
        acquisition = self.client.get(f"/matches/{match_id}/live", self.settings.detail_ttl)
        data = acquisition.data
        metadata = dict(match_id=match_id, retrieved_at_utc=acquisition.retrieved_at,
                        cache_age_seconds=acquisition.cache_age_seconds)
        try:
            if data["match_id"] != match_id:
                raise DataError("MATCH_CONTEXT_INCONSISTENT", "Provider returned a different match", 422)
            metadata = dict(match_id=match_id, retrieved_at_utc=acquisition.retrieved_at,
                cache_age_seconds=acquisition.cache_age_seconds,
                provider_fetched_at=data.get("fetched_at"), provider_age_seconds=data.get("age_seconds"),
                provider_stale=data.get("stale"), raw_clock=json.dumps(
                    {k:data["clock"][k] for k in ("period", "minute", "added", "elapsed_seconds", "display")}, sort_keys=True))
            metadata["reported_stats"] = reported_statistics(data.get("stats"))
            if data.get("stale") is not False:
                raise DataError("MATCH_CONTEXT_INCONSISTENT", "Provider snapshot is stale or freshness is unknown", 422)
            if not isinstance(data.get("lineups"), dict):
                raise DataError("LINEUP_UNAVAILABLE", "Confirmed starting lineups are unavailable", 422)
            period, minute = normalize_clock(data)
            for event in data["events"]:
                if period in ("1H", "2H") and event.get("minute") == minute and event.get("added", 0) > data["clock"]["added"]:
                    raise DataError("MATCH_CONTEXT_INCONSISTENT", "Incident added time is after the live clock", 422)
            state = normalize(data, data["lineups"], data["events"], period=period, minute=minute,
                              retrieved_at=acquisition.retrieved_at, stats=data.get("stats") or [],
                              score=(data["score_home"], data["score_away"]), historical=False,
                              on_pitch=data["on_pitch"])
            return MatchContext(**metadata, eligible=True, checkpoint=state)
        except DataError as exc:
            if data.get("match_id") == match_id:
                metadata["overview"] = live_overview(data)
            return MatchContext(**metadata, eligible=False, eligibility_code=exc.code, eligibility_reason=exc.message)
        except (KeyError, TypeError, ValueError):
            raise DataError("PROVIDER_INVALID_RESPONSE", "Detailed live response schema is unsupported") from None

    def discover(self) -> dict:
        """No documented dedicated list route. Bounded UTC schedule candidates verified individually.

        Coverage is explicitly partial: the known played-filter defect cannot be fixed client-side.
        Never claim an empty candidate scan proves there are no live matches.
        """
        def load():
            now = utcnow()
            day = self.client.get(f"/date/{now.date().isoformat()}?status=all", self.settings.discovery_ttl)
            rows = day.data.get("matches")
            if not isinstance(rows, list):
                raise DataError("PROVIDER_INVALID_RESPONSE", "Fixture inventory schema is unsupported")
            candidates = []
            try:
                for row in rows:
                    kickoff = datetime.fromisoformat(row["time_utc"].replace("Z", "+00:00"))
                    age = (now-kickoff).total_seconds()
                    if row.get("status") in ("started", "halftime") or (0 <= age <= 3*3600 and row.get("status") == "not_started"):
                        candidates.append(row)
            except (KeyError, TypeError, ValueError):
                raise DataError("PROVIDER_INVALID_RESPONSE", "Fixture clock or identity schema is unsupported") from None
            candidates.sort(key=lambda r: (r.get("status") not in ("started", "halftime"), r["time_utc"]))
            fixtures, failures = [], []
            for row in candidates[:self.settings.candidate_limit]:
                try:
                    fetched = self.client.get(f"/matches/{row['id']}/live", self.settings.detail_ttl)
                    d = fetched.data
                    if d["match_id"] != row["id"]:
                        raise ValueError("identity mismatch")
                    if d.get("live") is not True or d.get("status") not in ("started", "halftime"):
                        continue
                    fixtures.append({"match_id": row["id"], "provider_match_id": row["id"],
                        "competition": row.get("league", {}).get("name"),
                        "home_team": {k: d["home_team"][k] for k in ("id", "name")},
                        "away_team": {k: d["away_team"][k] for k in ("id", "name")},
                        "score": [d["score_home"], d["score_away"]], "status": d["status"],
                        "clock": {k:d["clock"][k] for k in ("period", "minute", "added", "elapsed_seconds", "display")},
                        "retrieved_at_utc": fetched.retrieved_at.isoformat(),
                        "source_updated_at_utc": None, "provider_fetched_at": d.get("fetched_at"),
                        "provider_age_seconds": d.get("age_seconds"), "provider_stale": d.get("stale"),
                        "lineup_available": all(d.get("lineups", {}).get(s, {}).get("confirmed") is True for s in ("home", "away")),
                        "intervention_eligibility": "not yet established; retrieve details"})
                except DataError as exc:
                    failures.append({"match_id": row["id"], "code": exc.code})
                except (KeyError, TypeError, ValueError):
                    failures.append({"match_id": row.get("id"), "code": "PROVIDER_INVALID_RESPONSE"})
            return Acquisition({"status": "LIVE_MATCHES_AVAILABLE" if fixtures else "NO_LIVE_MATCHES_VERIFIED",
                "fixtures": fixtures, "provider_available": True, "partial": True,
                "discovery_method": "bounded current UTC date/all candidates plus per-match live verification",
                "limitations": ["No dedicated live list route in official OpenAPI; date status is unreliable.",
                                "Current UTC date only; previous-day and more than five candidate fixtures can be omitted."],
                "candidate_count": len(candidates), "checked_count": min(len(candidates), self.settings.candidate_limit),
                "failures": failures}, utcnow())
        try:
            result = self.discovery_cache.get("live", self.settings.discovery_ttl, load, stale_seconds=120)
            return {**result.data, "retrieved_at_utc": result.retrieved_at.isoformat(),
                    "cache_age_seconds": result.cache_age_seconds, "cache_stale": result.stale}
        except DataError as exc:
            return {"status": exc.code, "fixtures": [], "provider_available": False,
                    "message": exc.message, "partial": True, "cache_stale": False}


class ReplayBundle(FrozenModel):
    schema_version: str = Field(pattern="^replay-bundle-v1$")
    normalizer_version: str = Field(pattern="^pitchapi-checkpoint-v1$")
    scenario_id: str = Field(pattern=r"^[A-Za-z0-9_-]{1,80}$")
    prepared_at_utc: datetime
    checkpoint_definition: str = Field(pattern="^end_of_FirstHalf$")
    checkpoint: ProviderMatchState
    rights_references: tuple[str, ...] = Field(min_length=1)
    usage: str = Field(pattern="^local-only; public deployment approval pending$")
    integrity_hash: str


class HistoricalStore:
    """No provider dependency. Invalid bundles are quarantined with sanitized diagnostics."""
    def __init__(self, directory: str):
        self.directory = Path(directory)
        self.contexts: dict[str, MatchContext] = {}
        self.errors: list[dict] = []
        for path in sorted(self.directory.glob("*.json"))[:8]:
            try:
                if path.stat().st_size > 100_000:
                    raise ValueError("bundle size")
                raw = json.loads(path.read_text(encoding="utf8"))
                bundle = ReplayBundle.model_validate(raw)
                if digest({k:v for k,v in raw.items() if k != "integrity_hash"}) != bundle.integrity_hash:
                    raise ValueError("integrity")
                state = bundle.checkpoint
                if state.source_type != "historical" or state.period != "HT" or state.minute != 45:
                    raise ValueError("checkpoint")
                if bundle.scenario_id in self.contexts:
                    raise ValueError("duplicate scenario")
                self.contexts[bundle.scenario_id] = MatchContext(match_id=state.provider_match_id,
                    eligible=True, checkpoint=state, retrieved_at_utc=state.retrieved_at_utc,
                    consistency="Validated local FirstHalf projection; continuation is absent from bundle.")
            except (ValueError, TypeError, KeyError, OSError):
                self.errors.append({"code": "HISTORICAL_BUNDLE_INVALID", "message": "A local replay bundle was quarantined"})

    def inventory(self):
        return {"status": "AVAILABLE" if self.contexts else "HISTORICAL_BUNDLE_UNAVAILABLE",
                "scenarios": [{"scenario_id": sid, "match_id": c.match_id,
                               "teams": [t.display_name for t in c.checkpoint.teams],
                               "minute": c.checkpoint.minute, "score": c.checkpoint.score,
                               "usage": "local-only; public deployment approval pending"} for sid,c in self.contexts.items()],
                "errors": self.errors, "synthetic_fallback": "/api/v1/demo/scenarios"}

    def get(self, sid: str) -> MatchContext:
        if sid not in self.contexts:
            raise DataError("MATCH_NOT_FOUND", "Validated local historical replay is unavailable", 404)
        return self.contexts[sid]


def prepare_bundle(match, lineups, events, stats, shots, *, retrieved_at: datetime, scenario_id: str) -> dict:
    state = historical_checkpoint(match, lineups, events, stats, shots, retrieved_at)
    raw = dict(schema_version="replay-bundle-v1", normalizer_version=VERSION, scenario_id=scenario_id,
               prepared_at_utc=utcnow().isoformat(), checkpoint_definition="end_of_FirstHalf",
               checkpoint=state.model_dump(mode="json"), rights_references=["https://pitchapi.dev/terms",
               "docs/feasibility/data-rights.md; independent upstream uncertainty; public gate retained"],
               usage="local-only; public deployment approval pending")
    raw["integrity_hash"] = digest(raw)
    ReplayBundle.model_validate(raw)
    return raw
