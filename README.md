# XICraft Football

Current hosted repair status (7 December 2026): [open XICraft](https://xicraft-web-mcgnlphj.onslate.in). Desktop/mobile synthetic journeys, hosted Groq and local numerical parity pass; live connectivity is verified subject to fixture eligibility. See the [Catalyst repair report](docs/integration/catalyst-deployment-repair.md) for current deployment evidence and limits; older phase-specific deployment blockers below are historical.

Phase5F submission profile: labelled synthetic demos, manual formations/roles/tactics, baseline/alternative comparison and Groq/fallback advice. Historical replay/reveal and substitutions are explicitly deferred for this release. Owner-confirmed public live access is now authorized through PITCHAPI_ENABLED=true and PITCHAPI_PUBLIC_USE_CONFIRMED=true, with server-only credentials and existing eligibility/budget guards. Deployment must use the sanitized source artifact, not this repository history. See [Phase5F deployment configuration](docs/integration/phase5f-report.md).

**Same match. Your tactics. A different story.**

A live-first, AI-powered football tactical sandbox for the Dream11 hiring assignment. Fans select either participating team, branch from a supported current match minute, change tactics and explore a hypothetical continuation while the real match proceeds independently.

Historical replay is a mandatory secondary experience and reliable demonstration mode, independent of live credentials, credits, outages or fixture availability. The total build budget is 36 hours; the absolute submission deadline and budget start time are not supplied.

## Current status

Phase 5D connects manual, read-only tactical diagnosis and trusted simulation explanation to the existing backend, alongside core discovery, immutable sessions, manual tactics and numerical comparisons. Two genuine synthetic Groq requests passed validation; deterministic fallbacks remain independent of simulation. See the [frontend setup](frontend/README.md) and [Phase 5D report](docs/integration/phase5d-report.md). Phase 5E verifies the supported local journey in real desktop/mobile/tablet/keyboard Chrome tests and resolves targeted navigation/state/accessibility defects. Public release remains NO-GO; see the [acceptance report](docs/integration/phase5e-report.md) and [release blockers](docs/integration/release-blockers.md). Unverified hero media is excluded; the preserved layout uses an original CSS/SVG backdrop. The independent legacy mock workflow is explicit opt-in only. No public deployment or real replay packaging is authorized by this update.
Phase 2 backend is implemented and verified locally: PitchAPI transport, conservative live normalization, immutable server-owned snapshots, snapshot-backed simulation and credential-free local historical replay. Numerical equations and coefficients remain unchanged. See the [Phase 2 report](docs/backend/phase2-report.md) for tests, real-provider evidence and acceptance limits. Live discovery is explicitly partial because the provider date inventory misclassifies ongoing matches and no dedicated live-list route is documented. The real replay bundle stays ignored/local-only; a clean checkout has synthetic demos and an empty historical inventory until a validated permitted bundle is installed. Phase 4 read-only advisory AI backend is authorized in parallel with independently developed Phase 3 frontend. Public deployment remains unapproved.

PitchAPI is the owner-approved primary provider for both live and historical match experiences. Provider-level usage permission is ESTABLISHED under [PitchAPI Terms of Use](https://pitchapi.dev/terms), version last updated 29 November 2026, verified 5 December 2026. The published grant covers commercial use, research, publishing, redistribution and derivative works without field-of-use limits or mandatory provider attribution. Independent third-party upstream rights verification has NOT been completed; that remains a separate residual uncertainty, not a reason to reopen provider selection or delay independent synthetic simulation.

Retain server-only credentials, ignored raw/local data, bounded requests, data minimization and immutable prefix-only snapshots with future-data leakage tests. Avoid unnecessary raw dataset redistribution and third-party crests, photos, editorial text or other copyrighted assets. Prefer minimized derived tactical summaries and engine-owned evidence for external AI; this preference does not certify independent upstream permissions or authorize sending raw payloads. Apify, Sportmonks and API-Football are inactive alternatives; no automatic fallback or renewed exhaustive provider search.

## Planned architecture
LiveMatchProvider / HistoricalMatchProvider -> validation and normalization -> immutable MatchState -> tactical interaction rules -> shared numerical simulation -> results and grounded AI explanations.

AI advises on tactics and explains grounded evidence; users make all changes manually; it never generates numerical outcomes. A frozen branch never consumes subsequent real events. PitchAPI is the approved primary provider. Apify, Sportmonks and API-Football remain inactive alternatives. Provider approval does not imply production integration, full coverage or independent upstream clearance.

Python 3.13/FastAPI/Pydantic and the standard-library numerical kernel are implemented. Next.js/React/TypeScript frontend work proceeds independently in Phase 3; Phase 4 adds a read-only server AI adapter. Deployment remains gated. NumPy is unnecessary for the approved kernel and has not been added.

## Documentation
- [IDEA.md](IDEA.md): vision, rationale and decision history.
- [PRD.md](PRD.md): scope, requirement IDs and acceptance criteria.
- [TRD.md](TRD.md): proposed contracts, model and verification gates.
- [AGENTS.md](AGENTS.md): repository workflow and guardrails.
- [PROGRESS.md](PROGRESS.md): execution ledger, evidence and next gate.

## Development prerequisites and secrets
Use Python 3.13 (tested 3.13.15) from the repository root. Exact runtime and test dependencies are pinned in backend/requirements.txt and backend/requirements-dev.txt. No credentials are required for synthetic mode.

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt
.venv/Scripts/python.exe -m pip check
.venv/Scripts/python.exe -B scripts/run_tests.py
.venv/Scripts/python.exe -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/docs` for OpenAPI controls. On POSIX use `.venv/bin/python` instead. No editable install or second package manager is required. Serve from the repository root because production intentionally reuses the retained numerical kernel.

Read the [backend API reference](docs/backend/api-reference.md) for a tested PowerShell simulation request, complete generated JSON request/response and configuration. Run `.venv/Scripts/python.exe -B scripts/benchmark_backend.py` to reproduce local timings, loopback startup smoke and examples. This replaces only Phase 1 synthetic examples/benchmarks, never the original research results. The measured 2,000-run local API median is about 0.118 seconds; this is not a hosted SLA.

The provider reads `PITCHAPI_API_KEY` from the process environment or the ignored root `.env`. Set `PITCHAPI_ENABLED=false` to disable provider acquisition. Missing credentials do not prevent startup, synthetic simulation or validated local replay. Actual keys, raw responses and replay bundles remain ignored. Use one worker; caches and snapshots are process-local. Configure optional `XICRAFT_CORS_ORIGINS` (comma-separated explicit origins), `XICRAFT_MAX_BODY_BYTES` (default 65536) and `XICRAFT_MAX_CONCURRENT_SIMULATIONS` (default 2) through the process environment. Default CORS permits no cross-origin browser access. Public rate limiting/resource protection must be finalized before deployment.

## Feasibility evidence and checks
Read the [Phase 0B report](docs/feasibility/phase0b-report.md), [rights matrix](docs/feasibility/data-rights.md) and [alternative providers](docs/feasibility/alternative-providers.md). Historical research candidate: Germany-Japan, match 3857284; this is not an approved public replay dataset. Raw data and credentials remain ignored. StatsBomb research findings require source credit/logo before publication; raw bundle redistribution/external AI use is not approved.

Run the isolated feasibility suite:
```powershell
python -B -m unittest discover -s tests/feasibility -v
```
The Phase 0D run passed80 tests with zero skips (56 unchanged plus24 hardening regressions). Actual-source cases require ignored local research data and skip explicitly in a clean checkout. Synthetic cases need no network. The retained research scripts are not production providers. inspect_sources.py performs metadata GETs only but transfer can consume credits; inspect_historical.py uses local files by default. Read the rights report before any optional acquisition; no automatic provider run exists.

## Phase 2 local workflow and next gate

```powershell
# Offline: requires the retained, ignored Phase 0B.1 source files.
.venv/Scripts/python.exe -B scripts/prepare_replay.py
$env:PITCHAPI_ENABLED='false'
.venv/Scripts/python.exe -B scripts/benchmark_phase2.py
.venv/Scripts/python.exe -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8000 --workers 1
```

The replay is Universitario–Sport Huancayo (`m_1zqjaw`), halftime 2–1. Source future results are absent from the bundle. Preparation makes no HTTP call. Ordinary replay/simulation does not depend on provider credentials, availability or fixtures. Missing/invalid bundles produce a historical-unavailable inventory; fictional scenarios remain separately labelled at `/api/v1/demo/scenarios`.

Use `GET /api/v1/matches/live` for bounded on-demand discovery, retrieve a match detail to check eligibility, then `POST .../snapshot` with `{}`. Send the returned snapshot ID, controlled-team ID and alternative tactics to the existing simulation endpoint. Full routes, tested examples, TTL settings and errors are in the [API reference](docs/backend/api-reference.md).

The explicit authenticated smoke script requires `--authorized-phase2` and persists attempt reservations under ignored `data/unapproved/phase2-smoke/requests.json`; its Phase 2 cap is 30 across invocations. **24 attempts have been used**, including owner-requested selected-match retry and formation-extension diagnostics after Phase5E; no further call is needed for the report. Production client limits are per process, not account-wide. No automatic polling or provider fallback exists. Historical Phase 0B.1's separate ten-request script remains exhausted and unchanged.

Review the bounded discovery coverage and local-only historical packaging before Phase 3. Public provider-data deployment remains unapproved; upstream rights verification is incomplete. No synthetic fallback is claimed to satisfy real replay. No next phase is authorized by this implementation.

Reproduce the synthetic experiments and benchmark without network, credentials or raw data:
```powershell
python -B -m scripts.feasibility.simulation.experiments
python -B -m scripts.feasibility.simulation.benchmark
```
These overwrite only synthetic result artifacts under docs/feasibility/results. The [methodology](docs/feasibility/simulation-methodology.md), [rules](docs/feasibility/tactical-rule-registry.md), [sensitivity findings](docs/feasibility/coefficient-sensitivity.md) and [proposed roadmap](docs/feasibility/implementation-roadmap.md) document assumptions and remaining approval gates.

Reproduce hardening, original E01-E12 and benchmark reruns, candidate analysis and sensitivity:
```powershell
python -B -m scripts.feasibility.simulation.hardening
```
Writes synthetic phase0d-results.json; original0C artifacts remain unchanged (legacy reruns use ignored tmp). Default compare() remains the legacy research model; explicit CandidateCoefficients and a trusted expected snapshot hash select synthetic-shot-0d.1. This is a reviewed-candidate boundary, not a production API. The earlier direct0C commands above overwrite0C artifacts if explicitly run; use hardening for preservation-aware comparisons.


## Phase 4 owner-approved scope - 5 December 2026

Phase 4 is authorized in parallel with independent Phase 3 frontend work. All formation, assignment, player instruction and team-control changes remain manual. P0 AI: context-aware diagnosis, grounded simulation explanation and graceful deterministic fallback. P1 read-only tactical review may be deferred. Former natural-language mutation and action-confirmation workflows are superseded; configuration by natural language is P2. AI cannot mutate state, change numbers or initiate simulations. Numerical engine authority, immutable opposition and prefix-only snapshots remain mandatory. No frontend edits, public deployment, paid expenditure or Phase 5 is authorized. Provider-backed external processing remains restricted pending applicable permissions.


## Advisory AI backend (Phase 4)

All tactical editing is manual. `GET /api/v1/ai/status`, `POST /api/v1/ai/diagnose` and `POST /api/v1/ai/explain` provide independent read-only panels. Diagnose accepts a stored snapshot ID or the explicit fictional `demo:S02` / `demo:S04` references. Simulation responses expose `X-XICraft-Simulation-Id`; retain that header to request an explanation. Existing simulation JSON and numerical behavior are preserved.

AI starts disabled and requires no credentials for deterministic summaries. Configure server-only `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-20b`, `AI_ENABLED=true` and `AI_FREE_TIER_CONFIRMED=true` only after verifying unpaid project access. Optional settings are in `.env.example`. The six-attempt cap is process-local; the explicit smoke script additionally persists its six-attempt budget. No paid access is authorized. Provider-backed data always uses local deterministic summaries until external-processing permission is established; only exact authored fictional demos qualify for Groq. Groq prioritizes server-authored evidence rather than producing unrestricted prose.

```powershell
.venv/Scripts/python.exe -B scripts/run_tests.py
.venv/Scripts/python.exe -B scripts/benchmark_ai.py
# Optional, only with configured credentials and verified free-tier access:
.venv/Scripts/python.exe -B scripts/smoke_groq.py --authorized-phase4
```

See the [AI API reference](docs/backend/ai-api-reference.md), [frontend handoff](docs/frontend/ai-integration-handoff.md) and [Phase 4 report](docs/backend/phase4-report.md). Real Groq smoke and quality remain pending when credentials are absent. No frontend source, public deployment or Phase 5 work is included.

## Additional formation support

The current backend supports six templates, including3-4-2-1. It uses the existing validated role rules and unchanged coefficients; original-formation outcomes remain numerically identical. See the [formation extension report](docs/backend/formation-extension.md). Restart the backend to load it; the owner elected to leave the current service running until their own restart. The selected live fixture also has an independent ambiguous player-change ordering blocker, so formation support alone does not establish eligibility. No Phase6/public-release gate is cleared by this extension.
