"""Read-only orchestration, bounded result retention, grounded cache and explicit fallbacks."""
from collections import OrderedDict
from dataclasses import dataclass
import hashlib
import threading
import time
from typing import Protocol
from pydantic import ValidationError
from ..provider import DataError, utcnow
from ..schemas import SimulationResult
from .client import AIProviderError, GroqClient
from .config import AISettings
from .grounding import validate_selection
from .prompts import PROMPT_VERSIONS, build_prompt
from .schemas import (AIResponseMetadata, AIServiceStatus, AnalysisSection, AnalysisSelection,
                      SelectionSection, SimulationExplanation, TacticalDiagnosis)


class AnalysisProvider(Protocol):
    def generate(self, prompt: str, schema: dict, timeout: float) -> str: ...


@dataclass(frozen=True)
class RetainedResult:
    payload: str
    external_eligible: bool


class ResultRegistry:
    def __init__(self, settings: AISettings, clock=time.monotonic):
        self.size, self.ttl, self.clock = settings.result_size, settings.result_ttl, clock
        self.entries = OrderedDict()
        self.expired = OrderedDict()
        self.lock = threading.Lock()

    def _prune(self):
        for key, (created, _) in list(self.entries.items()):
            if self.clock() - created >= self.ttl:
                del self.entries[key]
                self.expired[key] = None
        while len(self.expired) > self.size:
            self.expired.popitem(last=False)

    def put(self, result: SimulationResult, *, external_eligible=False) -> str:
        payload = result.model_dump_json()
        key = "simulation-" + hashlib.sha256(payload.encode()).hexdigest()
        with self.lock:
            self._prune()
            self.expired.pop(key, None)
            self.entries[key] = (self.clock(), RetainedResult(payload, external_eligible))
            self.entries.move_to_end(key)
            while len(self.entries) > self.size:
                self.entries.popitem(last=False)
        return key

    def get(self, key: str) -> tuple[SimulationResult, bool]:
        with self.lock:
            self._prune()
            if key in self.expired:
                raise DataError("SIMULATION_EXPIRED", "Simulation expired; manually run a new simulation", 410)
            if key not in self.entries:
                raise DataError("SIMULATION_NOT_FOUND", "Simulation reference is missing or was evicted", 404)
            retained = self.entries[key][1]
        return SimulationResult.model_validate_json(retained.payload), retained.external_eligible


def fallback_selection(bundle):
    # Required facts always survive prioritization; optional candidates fill remaining slots.
    return AnalysisSelection(sections=tuple(SelectionSection(section=name, evidence_ids=tuple(
        list(bundle.required.get(name, ())) + [eid for eid in allowed if eid not in bundle.required.get(name, ())]
    )[:5]) for name, allowed in bundle.allowed.items()))


class AIService:
    def __init__(self, settings: AISettings, provider: AnalysisProvider | None = None, clock=time.monotonic):
        self.settings, self.clock = settings, clock
        self.provider = provider or GroqClient(settings)
        self.lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(settings.concurrency)
        self.cache = OrderedDict()
        self.inflight = set()
        self.attempts = 0

    def availability(self):
        if not self.settings.enabled:
            return "disabled"
        if not self.settings.api_key or self.settings.api_key.startswith("your_"):
            return "missing_credentials"
        if not self.settings.free_tier_confirmed:
            return "free_tier_unconfirmed"
        return "configured"

    def status(self):
        return AIServiceStatus(availability=self.availability(),
                               credentials_configured=bool(self.settings.api_key and not self.settings.api_key.startswith("your_")))

    def analyze(self, bundle, *, evidence_ms=0):
        start = self.clock()
        key = (bundle.content_hash, self.settings.model, PROMPT_VERSIONS[bundle.analysis_type])
        timings = {"evidence": evidence_ms, "prompt": 0., "provider": 0., "parse": 0., "grounding": 0.}
        reason = "external_processing_restricted" if not bundle.external_eligible else None
        if reason is None and self.availability() != "configured":
            reason = self.availability()
        if reason is None:
            with self.lock:
                cached = self.cache.get(key)
                if cached and self.clock() - cached[0] < self.settings.cache_ttl:
                    self.cache.move_to_end(key)
                    return cached[1].model_copy(update={"metadata": cached[1].metadata.model_copy(update={
                        "cached": True, "timings_ms": {"evidence": evidence_ms,
                            "cache": (self.clock()-start)*1000, "total": evidence_ms+(self.clock()-start)*1000}})})
                if key in self.inflight or not self.slots.acquire(blocking=False):
                    reason = "analysis_busy"
                else:
                    self.inflight.add(key)
            if reason is None:
                try:
                    selection, reason = self._generate(bundle, timings, start)
                finally:
                    with self.lock:
                        self.inflight.discard(key)
                    self.slots.release()
        if reason:
            selection = fallback_selection(bundle)
        validate_selection(selection, bundle)
        lookup = {e.evidence_id: e for e in bundle.evidence}
        sections = {s.section: s for s in selection.sections}
        response_type = TacticalDiagnosis if bundle.analysis_type == "diagnosis" else SimulationExplanation
        response = response_type(headline=("Tactical briefing: explore the trade-offs manually" if bundle.analysis_type == "diagnosis"
                                          else "Simulation explanation: hypothetical tactical trade-offs"),
            sections=tuple(AnalysisSection(section=name, items=tuple(lookup[eid] for eid in sections[name].evidence_ids))
                           for name in bundle.allowed),
            metadata=AIResponseMetadata(analysis_type=bundle.analysis_type,
                response_source="deterministic" if reason else "groq", model_identifier=None if reason else self.settings.model,
                prompt_version=PROMPT_VERSIONS[bundle.analysis_type], snapshot_id=bundle.snapshot_id,
                controlled_team_id=bundle.controlled_team_id,
                simulation_id=bundle.simulation_id, evidence_hash=bundle.content_hash, generated_at_utc=utcnow(),
                fallback_used=bool(reason), fallback_reason=reason,
                limitations=("AI selects and orders server-authored evidence; no unrestricted generated prose.",
                             "Selection relevance can be imperfect; grounding checks do not validate football expertise.",
                             "Numerical model is uncalibrated; all tactical changes remain manual."),
                timings_ms={**timings, "total": evidence_ms+(self.clock()-start)*1000}))
        # Only validated model successes are cached. A transient failure cannot poison recovery.
        if not reason:
            with self.lock:
                self.cache[key] = (self.clock(), response)
                self.cache.move_to_end(key)
                while len(self.cache) > self.settings.cache_size:
                    self.cache.popitem(last=False)
        return response

    def _generate(self, bundle, timings, start):
        stage = self.clock()
        prompt = build_prompt(bundle)
        schema = AnalysisSelection.model_json_schema()
        timings["prompt"] = (self.clock()-stage)*1000
        if len(prompt.encode()) > self.settings.max_input_bytes:
            return None, "input_too_large"
        reason = "invalid_output"
        for _ in range(self.settings.retries + 1):
            remaining = self.settings.timeout - (self.clock()-start)
            if remaining <= 0:
                return None, "timeout"
            with self.lock:
                if self.attempts >= self.settings.request_limit:
                    return None, "request_budget_exhausted"
                self.attempts += 1
            stage = self.clock()
            try:
                raw = self.provider.generate(prompt, schema, remaining)
                timings["provider"] += (self.clock()-stage)*1000
                if self.clock()-start >= self.settings.timeout:
                    return None, "timeout"
                if len(raw.encode()) > self.settings.max_output_bytes:
                    return None, "output_too_large"
                stage = self.clock()
                selection = AnalysisSelection.model_validate_json(raw)
                timings["parse"] += (self.clock()-stage)*1000
                stage = self.clock()
                validate_selection(selection, bundle)
                timings["grounding"] += (self.clock()-stage)*1000
                return selection, None
            except AIProviderError as exc:
                timings["provider"] += (self.clock()-stage)*1000
                # Never retry quota/auth/service errors; conserve the six-attempt budget.
                return None, exc.code
            except (ValidationError, ValueError, TypeError):
                reason = "grounding_or_schema_failure"
                # One corrective retry: reiterate constraints without echoing untrusted output.
                prompt += '\nPrevious response was rejected. Return only valid allowed evidence IDs; include all required IDs.'
            except Exception:
                # Provider exception text can contain credentials; never propagate it.
                return None, "provider_error"
        return None, reason
