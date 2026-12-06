"""Bounded REST API with synthetic contexts and server-owned provider checkpoints."""
import threading
import time
import asyncio
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from .catalog import TacticsCatalog, catalog
from .config import MODEL_VERSION, Settings
from .domain import FrozenModel
from .scenarios import DemoScenario, ScenarioSummary, scenario, summaries
from .schemas import ErrorBody, ErrorDetail, ErrorResponse, SimulationRequest, SimulationResult, ValidationRequest, ValidationResult
from .provider import DataError, PitchClient, ProviderSettings
from .matches import HistoricalStore, MatchContext, PitchProvider, SnapshotRegistry, StoredSnapshot
from .schemas import SnapshotSimulationRequest, TrustedSimulationRequest
from .service import InvalidTactics, run_simulation, validate_request
from .ai.config import AISettings
from .ai.service import AIService, ResultRegistry
from .ai.evidence import diagnosis, explanation
from .ai.schemas import (AIServiceStatus, DiagnoseRequest, ExplainRequest,
                         TacticalDiagnosis, SimulationExplanation)
from .release import ReleaseGuard


def error(status: int, code: str, message: str, details=()) -> JSONResponse:
    return JSONResponse(status_code=status, content=ErrorResponse(error=ErrorBody(code=code, message=message, details=details)).model_dump(mode="json"))


class BodyLimit:
    """Limit actual streamed bytes before JSON parsing, including chunked requests."""
    def __init__(self, app, limit: int):
        self.app, self.limit = app, limit

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        chunks = []
        size = 0
        deadline = time.monotonic() + 10
        while True:
            try:
                message = await asyncio.wait_for(receive(), timeout=max(0, deadline - time.monotonic()))
            except TimeoutError:
                return await error(408, "request_timeout", "Request body timed out")(scope, receive, send)
            if message["type"] == "http.disconnect":
                return
            size += len(message.get("body", b""))
            if size > self.limit:
                return await error(413, "body_too_large", "Request exceeds the configured body limit")(scope, receive, send)
            chunks.append(message)
            if not message.get("more_body", False):
                break
        index = 0

        async def replay():
            nonlocal index
            if index < len(chunks):
                message = chunks[index]
                index += 1
                return message
            return await receive()
        return await self.app(scope, replay, send)


class Health(FrozenModel):
    status: str = "ok"
    application_version: str = "0.2.0"
    model_version: str = MODEL_VERSION
    mode: str = "synthetic, optional live and local historical replay"


def create_app(settings: Settings | None = None, *, provider_settings: ProviderSettings | None = None,
               provider: PitchProvider | None = None, historical: HistoricalStore | None = None,
               registry: SnapshotRegistry | None = None, ai_settings: AISettings | None = None,
               ai_provider=None) -> FastAPI:
    settings = settings or Settings.from_env()
    provider_settings = provider_settings or ProviderSettings.from_env()
    owned_client = None if provider is not None else PitchClient(provider_settings)
    provider = provider or PitchProvider(owned_client)
    historical = historical or HistoricalStore(provider_settings.bundle_directory)
    registry = registry or SnapshotRegistry(provider_settings.snapshot_size, provider_settings.snapshot_ttl)
    ai_settings = ai_settings or AISettings.from_env()
    ai_service = AIService(ai_settings, ai_provider)
    results = ResultRegistry(ai_settings)

    @asynccontextmanager
    async def lifespan(_app):
        yield
        if owned_client:
            owned_client.close()

    app = FastAPI(lifespan=lifespan,title="XICraft match simulation API", version="0.2.0",
                  description="Uncalibrated exploratory model. Provider facts require server-owned snapshots; public deployment is not approved.",
                  responses={status: {"model": ErrorResponse} for status in (400, 404, 413, 422, 503, 500)})
    app.state.provider, app.state.historical, app.state.registry = provider, historical, registry
    app.state.ai, app.state.ai_results = ai_service, results
    slots = threading.BoundedSemaphore(settings.max_concurrent_simulations)
    app.add_middleware(BodyLimit, limit=settings.max_body_bytes)
    app.add_middleware(ReleaseGuard, settings=settings,
                       live_enabled=provider_settings.enabled and os.getenv('PITCHAPI_PUBLIC_USE_CONFIRMED', 'false').lower() == 'true')
    if settings.cors_origins:
        app.add_middleware(CORSMiddleware, allow_origins=list(settings.cors_origins),
                           allow_methods=["GET", "POST"], allow_headers=["Content-Type"],
                           expose_headers=["X-XICraft-Simulation-Id", "Retry-After"])

    @app.exception_handler(DataError)
    async def data_error(_request: Request, exc: DataError):
        return error(exc.status, exc.code, exc.message)

    @app.get("/api/v1/matches/live")
    def live_matches():
        return provider.discover()

    @app.get("/api/v1/matches/live/{match_id}", response_model=MatchContext)
    def live_detail(match_id: str):
        return provider.detail(match_id)

    @app.post("/api/v1/matches/live/{match_id}/snapshot", response_model=StoredSnapshot)
    def live_snapshot(match_id: str, body: FrozenModel):
        return registry.create(provider.detail(match_id))

    @app.get("/api/v1/matches/historical")
    def historical_matches():
        return historical.inventory()

    @app.get("/api/v1/matches/historical/{scenario_id}", response_model=MatchContext)
    def historical_detail(scenario_id: str):
        return historical.get(scenario_id)

    @app.post("/api/v1/matches/historical/{scenario_id}/snapshot", response_model=StoredSnapshot)
    def historical_snapshot(scenario_id: str, body: FrozenModel):
        return registry.create(historical.get(scenario_id))

    @app.get("/api/v1/snapshots/{snapshot_id}", response_model=StoredSnapshot)
    def snapshot_detail(snapshot_id: str):
        return registry.get(snapshot_id)

    @app.get("/api/v1/ai/status", response_model=AIServiceStatus)
    def ai_status():
        return ai_service.status()

    @app.post("/api/v1/ai/diagnose", response_model=TacticalDiagnosis)
    def ai_diagnose(body: DiagnoseRequest):
        started = time.perf_counter()
        if body.snapshot_id.startswith("demo:"):
            try:
                state = scenario(body.snapshot_id[5:]).snapshot
            except KeyError:
                raise HTTPException(404) from None
            eligible = True
        else:
            state, eligible = registry.get(body.snapshot_id).checkpoint, False
        try:
            evidence = diagnosis(state, body.controlled_team_id, external_eligible=eligible,
                                 snapshot_id=body.snapshot_id)
        except ValueError:
            return error(422, "unknown_controlled_team", "Controlled team must participate in the match")
        return ai_service.analyze(evidence, evidence_ms=(time.perf_counter()-started)*1000)

    @app.post("/api/v1/ai/explain", response_model=SimulationExplanation)
    def ai_explain(body: ExplainRequest):
        started = time.perf_counter()
        result, eligible = results.get(body.simulation_id)
        # Registry expiry/eviction is checked even if an interpretation was cached.
        if not result.synthetic:
            registry.get(result.snapshot_id)
        evidence = explanation(result, body.simulation_id, external_eligible=eligible)
        return ai_service.analyze(evidence, evidence_ms=(time.perf_counter()-started)*1000)

    def resolve(body):
        if isinstance(body, SnapshotSimulationRequest):
            snapshot = registry.get(body.snapshot_id).checkpoint
            return TrustedSimulationRequest(snapshot=snapshot, **body.model_dump(exclude={"snapshot_id"}))
        return body

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request: Request, exc: RequestValidationError):
        details = tuple(ErrorDetail(location=e["loc"], code=e["type"],
                                    message=e["msg"] if e["type"] == "value_error" else "Invalid or unsupported field value") for e in exc.errors())
        return error(422, "invalid_request", "Request validation failed", details)

    @app.exception_handler(HTTPException)
    async def http_error(_request: Request, exc: HTTPException):
        return error(exc.status_code, "not_found" if exc.status_code == 404 else "http_error",
                     "Resource not found" if exc.status_code == 404 else "HTTP request could not be handled")

    @app.exception_handler(Exception)
    async def unexpected(_request: Request, _exc: Exception):
        return error(500, "internal_error", "Simulation service could not complete this request")

    @app.get("/health", response_model=Health)
    def health():
        return Health()

    @app.get("/api/v1/catalog/tactics", response_model=TacticsCatalog)
    def tactics_catalog():
        return catalog()

    @app.get("/api/v1/demo/scenarios", response_model=tuple[ScenarioSummary, ...])
    def demo_scenarios():
        return summaries()

    @app.get("/api/v1/demo/scenarios/{scenario_id}", response_model=DemoScenario)
    def demo_scenario(scenario_id: str):
        try:
            return scenario(scenario_id)
        except KeyError:
            raise HTTPException(404) from None

    @app.post("/api/v1/simulations/validate", response_model=ValidationResult)
    def validate_tactics(body: ValidationRequest | SnapshotSimulationRequest):
        return validate_request(resolve(body))

    @app.post("/api/v1/simulations", response_model=SimulationResult)
    def simulations(body: SimulationRequest | SnapshotSimulationRequest, response: Response):
        if not slots.acquire(blocking=False):
            return error(503, "simulation_busy", "Simulation capacity is busy; retry shortly")
        try:
            resolved = resolve(body)
            result = run_simulation(resolved)
            # Only exact independently authored demo checkpoints qualify for external AI.
            # A synthetic label on arbitrary client input is not processing authorization.
            eligible = any(resolved.snapshot == scenario(sid).snapshot for sid in ("S02", "S04"))
            response.headers["X-XICraft-Simulation-Id"] = results.put(result, external_eligible=eligible)
            return result
        except InvalidTactics as exc:
            return error(422, "invalid_tactics", str(exc))
        finally:
            slots.release()

    return app


app = create_app()
