# Phase 5D - Groq advisory integration and validation

Recorded UTC: 2026-12-06T09:25:05Z. Owner brief authorizes Phase 5D only; owner separately confirmed verified unpaid access for the existing Groq project. No commit, push, deployment or Phase 5E work.

## Outcome and boundaries

**CONDITIONAL GO for Phase 5E after explicit owner approval.** Actual backend diagnosis and explanation are connected, trusted evidence and attribution preserved, genuine synthetic Groq validation succeeded, and required automated checks pass. This is not a production-readiness or final P0 verdict. Browser/mobile/keyboard, public hosting/resource protections, independently permitted replay packaging, historical reveal/observed-event contracts and applicable upstream/external-processing rights remain unresolved.

Small frontend adapter and grounded advisory panel reuse the centralized transport and existing button/badge/alert/card styling. No new dependency, model algorithm, backend application change, relaxed validation, autonomous action, conversational input, database, additional provider or public exposure. The existing numerical engine remains authoritative and independently usable when AI is disabled or fails.

## Endpoint and presentation integration

| Endpoint | Consumer and behaviour |
|---|---|
| GET `/api/v1/ai/status` | Runtime-decoded configuration details in advisory panel. This GET never invokes Groq; unavailable status does not block manual analysis. Configured is explicitly not provider health/quality. |
| POST `/api/v1/ai/diagnose` | Explicit sandbox button; `{snapshot_id,controlled_team_id}` only. Authored demos use `demo:S02`/`demo:S04`, stored contexts use actual registry ID. |
| POST `/api/v1/ai/explain` | Explicit result button; `{simulation_id}` only, from `X-XICraft-Simulation-Id` retained in `result.core.simulation_id`. Never uses local comparison UUID/session-route ID, reconstructed evidence or client numbers. |

`GroundedAdvisoryCard` renders seven diagnosis/eight explanation sections, every returned item, evidence ID/category/team, expandable source fields and full field provenance, headline, fallback reason, model/source, cache state, generation/prompt/hash/snapshot/team/result metadata and all response limitations. Text is React-escaped; no provider HTML/Markdown execution. Groq is labelled **Groq - AI-selected analysis**; fallback is **Deterministic model summary**. Neither HTTP 200 nor a controlled provider double is claimed as genuine Groq success.

Diagnosis always describes the frozen checkpoint and selected team. Its visible scope states that edited tactics are not assessed; editing/resetting the draft never silently sends new advice requests. Explanations refer to that completed original/alternative comparison. New requests are disabled while the current draft differs; any previously accepted content remains visibly associated with the earlier result. Missing header, expired/evicted/restarted/unknown references produce explicit errors, never automatic resimulation or evidence reconstruction. Earlier results remain immutable.

The adapter validates expected analysis type, exact snapshot/team/simulation identity, source/fallback/model consistency, finite nonnegative timings, UTC/offset timestamp, evidence hash, exact section set, item bounds, ID syntax/duplicates, categories/team/text/source fields and field provenance before rendering. The backend remains the only authority for permitted evidence membership, numerical text, section attribution and mandatory qualifications; no frontend catalogue or generated explanation was introduced.

## State and request management

Advisory state is separate from authoritative match/tactical/simulation state. Keyed component identity binds API origin, local session/result context and expected server references. Team/match/checkpoint/branch/result changes remount the analysis session; unmount and stale transitions abort requests, and cancelled late responses cannot be accepted. Identical server-evidence requests are synchronously locked even across different local result cards. No background analysis, retries, provider calls on edits or numerical mutation. Explicit retries remain possible after errors. The client deadline is 35s, covering the existing backend maximum 30s shared deadline; the backend retains its own bounds, concurrency, request budget and success cache. There is no competing frontend advice cache.

The standalone `/api/mock` flow stays explicit and isolated. Its flat analysis/status schema now has generic mock branding and labels its output **Standalone mock summary**, never Groq. Real panels use `advisoryApi` and actual backend response types. Legacy `aiApi` rejects real mode with `mock_only`; the obsolete Phase 5C pending assertion was updated while preserving its no-network/no-legacy-fallback intent. The earlier result-rendering test now verifies stale explanation blocking instead of a phase-pending placeholder. All original numerical expectations remain intact.

## Groq configuration and genuine validation

Existing transport was inspected: fixed Groq HTTPS chat-completions destination; server-only key; strict closed JSON-schema selection; no redirects/tools/SDK retries; byte/deadline/output bounds; local Pydantic and evidence validation. Default `openai/gpt-oss-20b` support was checked against [official model documentation](https://console.groq.com/docs/model/openai/gpt-oss-20b) and [strict structured outputs](https://console.groq.com/docs/structured-outputs). A key does not establish unpaid access: initial configuration was disabled/free-tier-unconfirmed. The owner explicitly verified unpaid access before requests.

`scripts/smoke_advisory.py --authorized-phase5d` temporarily used process-only `AI_ENABLED=true`, `AI_FREE_TIER_CONFIRMED=true`; ignored `.env` and production defaults were not edited. It used actual FastAPI HTTP handlers via TestClient, created a completed fictional S02 simulation, and requested diagnosis plus explanation through its returned header. Only exact independently authored synthetic evidence was eligible; live acquisition was disabled. Smoke-only settings set retries=0 and request_limit=2, retaining all parsing/grounding checks. Shared persisted migration ledger/exclusive lock has a six-attempt lifetime cap. Exactly **2 genuine provider requests**, **0 retries**, lifetime ledger **2/6**; no failure/load requests sent externally.

| Workflow | UTC | Model | End-to-end HTTP duration | Provider duration | Input/output/total tokens | Accepted result |
|---|---|---|---|---|---|---|
| Diagnosis, S02/Aster trailing | 2026-12-06T09:15:33.015090Z | openai/gpt-oss-20b | 1253.05ms | 1243.03ms | 1501 / 123 / 1624 | `groq`, fallback=false, cached=false |
| Explanation, completed S02 width alternative | 2026-12-06T09:15:34.343237Z | openai/gpt-oss-20b | 1326.84ms | 1320.09ms | 1386 / 174 / 1560 | `groq`, fallback=false, cached=false |

Both responses passed actual provider communication, structured parsing, permitted/required-evidence validation and frontend structural/identity decoding/rendering tests. Numerical evidence was server-authored, never supplied by the model. Diagnosis evidence hash `dbb8fc5e518a369f528e4604dcd732dc2dd060a488eb991f797b38deb35ba7d9`; explanation hash `a4e20d8d730d771d0fa62f62f8ebe83c722dab8c66395e6a1e4d59d2d384cc7a`. Simulation ID is retained in the genuine fixture, separate from local UI identity.

Sanitized synthetic outputs and available numeric usage are in `frontend/tests/fixtures/groq-advisory-smoke.json`. Smoke-only telemetry subclasses the existing transport to retain usage; production transport/API remain unchanged and do not expose usage. Local ignored ledger remains `data/unapproved/phase4-smoke/requests.json`; diagnostic stdout under ignored `tmp/phase5d`. No secrets/raw provider data in artifacts. A scan of phase-modified source/artifacts and generated browser JavaScript found no configured credential. This two-request local sample proves constrained integration, not hosted availability, calibrated forecasts or broad tactical expertise.

## Controlled fallback and qualitative review

`export_advisory_contracts.py` obtains actual offline HTTP responses with injected controlled providers. Fixture source labels explicitly distinguish test doubles from genuine outputs. Cases cover disabled service, missing credentials, timeout, rate limit, provider error, malformed JSON and schema-valid unsupported E999 evidence. All yield valid deterministic content, no false provider badge. Existing 212 backend tests additionally preserve free-tier gating, transport refusal/truncation/size/network handling, budgets, concurrency, cache, wrong-section/mandatory-evidence rejection, registry expiry, restricted processing and immutable evidence. No external limits were intentionally exhausted. Fixture generation normalizes only nondeterministic generation time/timings; evidence remains untouched, and `--check` matches the current offline API.

Small manual text review, with actual engine-backed values:

- Genuine trailing diagnosis correctly states Aster 0-1 at HT/minute45, six checkpoint shots each, conditional attacking-access versus cover trade-off, unknown current shape/performance and fixed assumed opposition. No player rating or unsupported observation.
- Genuine width explanation retains the adverse analytical win effect **-0.043697 percentage points** despite identical sampled W/D/L **0.064/0.207/0.729**. Expected remaining shots fall 5.700000 to5.679517; expected goals0.570000 to0.567952; opposition unchanged. Sensitivity[-0.054583,-0.032796]pp is correctly labelled engineering sensitivity, not confidence or causality. No cherry-picked favorable output.
- Leading Birch and attacking/defensive modifications were reviewed through controlled offline fixtures, not additional Groq calls. Leading advice weighs cover against lost access. Attacking fixture increases shots/goals while reducing own chance quality and exposing opposition quality; defensive fixture reduces opposition opportunity but sacrifices more attacking access while trailing. Numbers are actual engine evidence, not qualitative judgments of calibration; 40-run fixture sampling is deliberately not treated as precise forecasting.
- Weaknesses: constrained selection can be terse or generic (genuine trade-off section selected a general rule qualification rather than detailed signed contributions). Diagnosis cannot assess edited tactics, verified current formations, tracking or player performance. The default attacking/defensive local examples also change width; they are multi-control comparisons, not isolated causal experiments. Broader genuine leading/attacking/defensive relevance, fan clarity and interactive UX remain pending; two calls are insufficient to establish those qualities. No model changes or relaxed grounding were made to improve prose.

## Executed verification and regression comparison

| Command | Actual result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` | **212 tests, zero skips, OK,23.493s**; Phase5C baseline212 retained. |
| `.venv/Scripts/python.exe -B scripts/export_advisory_contracts.py`, then `... --check` | Eighteen fictional HTTP responses exported; repeat check passed, zero external calls. |
| Process flags above + `.venv/Scripts/python.exe -B scripts/smoke_advisory.py --authorized-phase5d` | Two genuine Groq selections accepted, no fallback/retries, usage/duration recorded above. |
| `npm.cmd test` in frontend | **10files,108tests,zero skips,6.80s**; Phase5C88 plus20. |
| `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` | **3files,11tests,zero skips,5.88s**; Phase5C7 plus4 actual offline advisory tests. |
| `npm.cmd run lint` in frontend | Passed without final diagnostics. |
| `npm.cmd run build` in frontend | Passed; final compile2.2s,TypeScript9.6s,7static pages2.0s. |
| `npm.cmd run typecheck` after final build | Passed. |
| `git diff --check`, `git diff --cached --check` | Passed; no index changes. |

New coverage includes genuine response/source rendering, all local fallback variants, complete sections/provenance, strict identity/malformed/partial rejection, exact request bodies, team/session/branch mapping, immutable inputs/results, duplicate cards, bounded timeout/retry, abort with late response, manual-only idle/loading/error/stale states and keyed hook lifecycle. Hook tests use controlled React hooks and static renderer; they are not browser/hydration tests. Actual loopback HTTP integration exercises either side of S02/S04, trusted no-change completed-result explanation, unknown reference404 and installed historical local deterministic diagnosis, with core simulation independent of AI.

Development failures: initial obsolete pending-render assertion was updated to the new authorized behaviour; a new badge expectation exposed UTF-8 text accidentally re-encoded by a Windows file-edit helper, corrected in source. Initial `pytest` invocation failed because pytest is not installed; the repository's required standard-library runner above executed the complete212 suite instead. Two new unused test-argument warnings were corrected. No tests were removed/skipped or backend checks weakened. Existing Starlette/HTTPX deprecation, Vite future config-loader and Next unrelated-parent-lock warnings remain; no dependency upgrades or warning suppression.

## HTTP/browser and historical status

Offline backend launched on127.0.0.1:8105 with `PITCHAPI_ENABLED=false`, `AI_ENABLED=false`, exact CORS origins127.0.0.1:3105/localhost:3105. Frontend production build used `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8105/api/v1`; server started on3105 (ready743ms). Root, encoded match/sandbox and missing-results-route HTML returned200; advisory POST preflight returned200 and the exact allowed origin. This confirms HTTP delivery only, not hydration or user interaction. Test servers stopped after verification.

Browser attempt: `cua.getState()` returned apps=[]/browsers=[]; `cua.createBrowserTab("iab",...)` returned **Browser is not available: iab.** No screenshot fidelity, hydration/click journey, mobile, keyboard/focus/touch, navigation/history or public-URL smoke is claimed. This limitation persists from Phase5C.

Historical inventory verified AVAILABLE,count1 using the existing ignored local bundle; no new acquisition, data packaging, redistribution or external processing. Provider-backed diagnosis remains deterministic and snapshot-bound. Historical reveal and observed-checkpoint-event capabilities remain unavailable under their existing contract/rights blockers; no future continuation exposed or sent to Groq.

## Complete Phase 5D modified-file inventory

Relative to the phase-start SHA256 manifest, including new files and overlapping pre-existing uncommitted Phase5A-C files:

- `PROGRESS.md`
- `README.md`
- `docs/backend/ai-api-reference.md`
- `docs/frontend/ai-integration-handoff.md`
- `docs/integration/integration-matrix.md`
- `docs/integration/phase5-implementation-plan.md`
- `docs/integration/phase5d-report.md`
- `frontend/README.md`
- `frontend/app/api/mock/[...path]/route.ts`
- `frontend/components/ai/advisory-card.tsx`
- `frontend/components/ai/grounded-advisory-card.tsx`
- `frontend/components/results/results-view.tsx`
- `frontend/components/tactics/sandbox-view.tsx`
- `frontend/lib/api/advisory.ts`
- `frontend/lib/api/index.ts`
- `frontend/tests/advisory-backend.integration.ts`
- `frontend/tests/advisory-state.test.ts`
- `frontend/tests/advisory.test.ts`
- `frontend/tests/core-api.test.ts`
- `frontend/tests/fixtures/advisory-contracts.json`
- `frontend/tests/fixtures/groq-advisory-smoke.json`
- `frontend/tests/simulation-rendering.test.ts`
- `frontend/types/advisory.ts`
- `frontend/types/api.ts`
- `frontend/vitest.core-integration.config.ts`
- `scripts/export_advisory_contracts.py`
- `scripts/smoke_advisory.py`

Local ignored smoke/manifest artifacts are listed above and are not submission files. Preservation audit confirms backend application, numerical/feasibility implementation, original backend tests, dependencies/lockfiles, earlier phase reports and previous core/simulation fixtures unchanged. No secret-file edit or Git add/commit/push/reset operation.

## Phase 5E prerequisites

Explicit owner approval before Phase5E. Carry browser/mobile/keyboard and genuine interactive user-flow verification forward; retain read-only evidence-selection limitations and exact source attribution. Settle historical reveal/observed-event contract decisions and permitted independent real replay packaging; resolve upstream/external-processing/public-asset permissions, partial live inventory and public hosting/HTTPS/per-client/cross-worker budget protections before release. Provider-backed data remains deterministic until applicable permission changes are explicitly approved. Keep this phase's two successful synthetic selections distinct from production readiness and final acceptance.
