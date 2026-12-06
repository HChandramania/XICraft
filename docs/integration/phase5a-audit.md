# Phase 5A frontend/backend integration audit

Audit date: 6 December 2026. Verification recorded at 2026-12-06T06:19:18Z and completed later in this session. Owner authorization: attached Phase 5A inspection, verification and planning brief; it supersedes the earlier prohibition on starting Phase 5 only for this audit. **No integration implementation is authorized.**

**Verdict: CONDITIONAL GO for Phase 5B, subject to explicit owner approval.** The numerical/backend foundation passes its existing regressions and the frontend builds, but the frontend is a standalone mock application with incompatible contracts. Phase 5B can implement the existing core contracts without numerical or backend API redesign. This verdict does not clear release, public provider data, real replay packaging, or genuine Groq success. Missing P0 historical reveal requires a separate owner decision before promising complete Phase 5 scope.

## Evidence and classification

Verified facts below come from source inspection, existing tests, generated OpenAPI and local HTTP probes. A passing mock test is not a passing frontend/FastAPI integration test. Prior provider evidence is historical evidence, not reacquired during this audit. Recommendations are proposed work, not approved scope changes.

Read context: AGENTS, IDEA, PRD, TRD, README and PROGRESS; backend Phase 1/2/4 reports, Groq migration report, API/AI references, model configuration, frontend AI handoff and frontend README/AGENTS. Reviewed application routes, domain/schema/catalogue/configuration/provider/normalization/simulation/AI layers, frontend pages, feature components, hooks, editing/storage helpers, mock route/catalogue/fixtures/engine and all existing test files. [Matrix](integration-matrix.md) records affected components and acceptance criteria; [plan](phase5-implementation-plan.md) orders proposed work.

Acceptance focus: FR-01–07, FR-09–17, FR-20–27; NFR-03–07. FR-08 natural-language mutation remains P2; AI review remains deferred P1. No scope expansion, UI redesign, engine change, secret edit, provider acquisition, paid request, commit, push or deployment occurred. Initial working tree was clean.

## Repository and architecture inventory

| Area | Actual implementation and responsibilities |
|---|---|
| Root | IDEA/PRD/TRD/AGENTS/PROGRESS/README; `.env.example`; `.gitignore`; `.venv` local Python environment. No root JS workspace package. |
| Backend application | `backend/app/api.py`: app factory, all routers declared inline, body/CORS/concurrency middleware and error handlers. `domain.py`: frozen domain. `schemas.py`: validation/simulation/result contracts. `catalog.py`, `scenarios.py`: real engine catalogue and authored demos. `config.py`: numerical/service settings. |
| Backend services | `provider.py`: bounded PitchAPI HTTP transport/cache/settings. `normalization.py`: conservative live/historical projection. `matches.py`: discovery, eligibility, local replay loader and snapshot registry. `service.py`: validation/result assembly. `engine.py`: adapter to retained `scripts/feasibility/simulation` kernel. No database/auth/queue. |
| AI | `backend/app/ai/{config,client,schemas,evidence,prompts,grounding,service}.py`: Groq transport, server-authored evidence selection, semantic validation, result registry, budgets/cache and deterministic fallback. `__init__.py` files are package markers. |
| Scripts | `run_tests.py`; offline preparation and backend/phase2/AI benchmarks; explicitly gated PitchAPI/Groq smoke scripts; retained feasibility inspection, checkpoint and numerical experiment scripts. Benchmarks can overwrite evidence files and were not rerun for this audit. |
| Backend tests | Six feasibility modules (checkpoint, historical, model hardening, simulation, simulation contracts, tactical rules); five production modules (domain, engine, API, provider, AI). Standard-library unittest discovery, HTTPX mocks and FastAPI TestClient. |
| Frontend runtime | Next.js 16.5.0 App Router, React/ReactDOM 19.3.1, strict TypeScript, Tailwind 4.3.3 with Turbopack CSS loader, Radix primitives, dnd-kit, Recharts, NumberFlow, Lucide, CVA/clsx/tailwind-merge. Versions/ranges in `frontend/package.json`, exact installed tree in lockfile. |
| Pages | `app/page.tsx`; `app/matches/[id]/page.tsx`; `app/sandbox/[snapshotId]/page.tsx`; `app/results/[resultId]/page.tsx`; per-route loading boundaries, root layout/styles, not-found. Page wrappers await route params and delegate to client feature views. |
| Components | `matches/{hero,match-centre,match-card,match-overview,team-badge}`; `tactics/{sandbox-view,sandbox-panels,football-pitch,team-tactics-panel}`; `results/{results-view,result-panels,outcome-comparison}`; `ai/advisory-card`; `layout/{app-shell,brand,page-loading,methodology-dialog}`; shared `ui` primitives/buttons/cards/badges/feedback/tooltips/animation/glass. |
| Frontend state/network | React local state; `hooks/use-query.ts` fetch lifecycle; `lib/api/client.ts` fetch/error/in-flight deduplication; `lib/api/index.ts` provisional endpoint wrappers; `types/api.ts` provisional types. `lib/tactics.ts` layout/manual editing helpers. `lib/session-store.ts` sessionStorage drafts/results. No global state framework. |
| Mock application | `app/api/mock/[...path]/route.ts`, `lib/mock/{catalogue,fixtures,engine}.ts`: independent fixture inventory, synthetic strengths, validation, numerical rules/Poisson sampler, timelines, AI summaries, result/idempotency stores. This is a second model, not an adapter to the Python engine. |
| Frontend checks/config | Three Vitest files: client 3, tactics 10, mock engine 11 tests; node test environment, no DOM/browser integration runner. ESLint Next presets; tsconfig includes generated `.next` route types. `next.config.ts` enables Cache Components/partial prefetch and Tailwind loader, no backend proxy. |
| Assets/docs | Local hero MP4 and still image, favicon, video instructions; frontend README. Google fonts are imported by root layout. No crests/player photos used by team components; independent rights for hero imagery/video were not established by this audit. |

## Backend endpoint verification

Actual app/OpenAPI: **16 method/path operations**, plus framework `/docs`, `/redoc`, `/openapi.json`. Names below are actual contracts; no inferred routes.

| Method and path | Request | Response/behavior |
|---|---|---|
| GET `/health` | None | `Health`: status, application/model version, mode. |
| GET `/api/v1/catalog/tactics` | None | `TacticsCatalog`: formations, slots, role constraints, numeric controls, allowed actions. |
| GET `/api/v1/demo/scenarios` | None | `ScenarioSummary[]`: S02 and S04, fictional labels, minute/score. |
| GET `/api/v1/demo/scenarios/{scenario_id}` | S02 or S04 | `DemoScenario`: full synthetic snapshot, suggested side/alternative. |
| GET `/api/v1/matches/live` | None | Discovery dict: status, fixtures, availability, partial coverage/failures/cache freshness. HTTP 200 can mean unavailable, not empty success. |
| GET `/api/v1/matches/live/{match_id}` | Provider match ID | `matches.MatchContext`: eligible/reason, optional checkpoint, acquisition fields. |
| POST `/api/v1/matches/live/{match_id}/snapshot` | `{}` only | `StoredSnapshot`; detail is acquired/validated again before freezing. |
| GET `/api/v1/matches/historical` | None | Inventory dict: status, scenarios, quarantine diagnostics, separate synthetic fallback URL. |
| GET `/api/v1/matches/historical/{scenario_id}` | Replay scenario ID | Local `matches.MatchContext`; no provider call. |
| POST `/api/v1/matches/historical/{scenario_id}/snapshot` | `{}` only | `StoredSnapshot`; local immutable checkpoint. |
| GET `/api/v1/snapshots/{snapshot_id}` | Registry ID | `StoredSnapshot` or 404/410. |
| POST `/api/v1/simulations/validate` | `ValidationRequest` OR `SnapshotSimulationRequest` | `ValidationResult`: valid, errors with location/code/message, string warnings. No change-list field. |
| POST `/api/v1/simulations` | `SimulationRequest` OR `SnapshotSimulationRequest` | `SimulationResult` JSON plus `X-XICraft-Simulation-Id` header. Both branches in one response. |
| GET `/api/v1/ai/status` | None | `AIServiceStatus`: availability, credentials-configured boolean, capabilities/fallback/restrictions. No health call. |
| POST `/api/v1/ai/diagnose` | `{snapshot_id, controlled_team_id}` | `TacticalDiagnosis`: headline, categorized sections/items, identity/fallback metadata. |
| POST `/api/v1/ai/explain` | `{simulation_id}` | `SimulationExplanation`, same envelope, completed-result evidence. |

No POST `/snapshots`, generic GET `/matches?source=...`, `/catalogue`, `/tactics/validate`, AI `/diagnosis` or `/explanation`, GET simulation result, substitution, tactical-review or actual-continuation reveal endpoint exists. Three representative nonexistent GET routes were confirmed 404 locally.

`FrozenModel` forbids extras and nonfinite numbers. `TacticalConfig` has formation, eleven `{slot:0..10, player_id}` assignments, `tactics` with six 0–1 numbers, and at most one `{player_id, action}` instruction per player. Seed defaults 20261205; runs default 2000, allowed 1–10000. Snapshot requests use server ID, participating controlled-team ID and alternative; synthetic requests carry the exact demo MatchState. **Synthetic validation excludes seed/runs**, unlike synthetic simulation; snapshot-reference validation accepts them through its shared request model. A probe with simulation-only fields correctly returned 422; removing those fields returned 200/valid.

Snapshots/branches: provider snapshots freeze current checkpoint, both original plans, player IDs and provenance; later provider events cannot update them. Opponent plan is fixed in both branches; outcome rates for both teams respond to the manual alternative. Results bind hashes, seed, run count, RNG/config/coefficient/kernel/adapter metadata. IDs in diagnosis use `demo:S02`/`demo:S04` for demos, not a fabricated provider registry ID. S04's internal snapshot ID is `S04-late`; retain these distinct identities.

There is no separately addressable branch ID or branch-create API. Baseline and alternative are fields in one engine response; the completed-result header is the reference for explanation, not a snapshot ID or durable results URL.

Player substitution distinction: ingestion reconstructs real pre-checkpoint substitutions and rejects impossible/ambiguous changes, dismissals/non-11v11. Manual editor/simulation accepts exactly the frozen on-pitch set; it cannot choose bench substitutes. This is an established MVP restriction in TRD, not a newly discovered missing substitution service.

## Contract and behavior mismatches

| ID / class | Evidence and smallest safe resolution |
|---|---|
| C01 integration gap, P0 | Frontend default is `/api/mock`; README real URL ends `/api` but backend is `/api/v1`. All wrappers except snapshot GET/simulation POST/AI status suffixes differ. Correct route dispatch and request/response decoding in frontend, not backend aliases. |
| C02 integration gap, P0 | One generic match ID loses mode; historical inventory has scenario ID distinct from provider match ID. Demo summaries omit team names, requiring detail hydration or loading placeholders. Retain `{source, resource_id, provider_match_id?}` and source-aware navigation; avoid full live-detail fanout for list cards. |
| C03 integration gap, P0 | Frontend Snapshot includes controlled side; backend stored snapshot is side-neutral and contains both teams. Keep controlled-team selection in client context and key drafts/analysis/results by snapshot + team. Support refresh/deep links; never guess side from suggested team. |
| C04 integration gap, P0 | Frontend mock seven formations includes unsupported 4-1-4-1/5-3-2. Backend five supported templates include WB role, absent in frontend RoleCode. Slots and catalogue coordinates are integers/0–1, frontend named slots/0–100. Use backend catalogue and player `eligible_positions`; scale only display coordinates. |
| C05 integration gap, P0 | Frontend categorical `team` fields/multiple instruction dimensions differ from numeric `tactics` and single role-compatible action. Proposed discrete control values 0/.5/1 follow backend suggestions; rename line/directness at transport boundary if preserving display labels. Replace unsupported goalkeeper distribution/overlap/roam/other mock actions, not approximate their effects. Preserve original numeric values exactly on no-change. |
| C06 confirmed incompatible behavior, P0 | Manual reassignment helper uses broad role groups/nearest slot without player eligibility. Pitch says out-of-position may incur a penalty; real validator hard-rejects illegal roles and has no such player penalty. Adapt editing to eligibility; show honest invalid state if no legal reassignment, never change domain eligibility. |
| C07 integration gap, P0 | Validation errors use location arrays and warnings are strings; UI expects fields and warning objects plus change-list. Add deliberate error mapping/general-error fallback and presentation-only tactical diff; no numerical effect calculation. Preserve canonical backend warning text. |
| C08 integration gap, P0 | Simulation frontend sends tactics/idempotency_key; backend requires controlled_team_id/alternative, rejects extras. Deduplication is client behavior, not server idempotency guarantee. Do not resend automatically after timeout; explicit rerun with same seed/input is reproducible. |
| C09 integration gap, P0 | Client discards response headers; backend result has no JSON ID and no GET retrieval route. Capture simulation reference header plus JSON; retain session result and identities. Explain missing/evicted results; do not reconstruct trusted AI evidence from client numbers. |
| C10 integration gap, P0 | Flat frontend goals/shots/quality, top scores, timeline, delta fields differ from BranchResult.parameters/distribution/representative_timeline and probability_delta_pp. Map parameters by team ID; scores follow team_order, W/D/L controlled side. Keep server sampled and analytical values distinct. Never replace engine timeline with mock sampling. |
| C11 integration gap, P0 | Mock ledger category/magnitude strings differ from actual signed team/variable contributions. Current result panels cannot render actual ledger. Display actual units, before/after, contribution, condition, rule/status; never reinterpret log/logit terms as percent changes or sum different units. |
| C12 integration gap, P0 | Mock sensitivity taxonomy differs from actual per-outcome classifications, ranges, missing-evidence flags and 27 cases. Render actual classification/assumptions verbatim or with exhaustive mapping and unknown fallback. Show Monte Carlo sampling error separately from coefficient sensitivity, not as calibration. |
| C13 confirmed frontend limitation, P0 | Sandbox prevents simulation when `!changes.any`. Backend supports exact no-change equality. Permit deliberate no-change run to inspect baseline and verify parity; keep change display honest. |
| C14 integration gap, P0 | Frontend AI types/labels/status still Gemini, flat lists and deterministic_fallback; backend Groq/deterministic is in metadata with headline/sections/evidence. Update render/types/wrappers, include team ID and actual simulation header ID; configured is not proven provider health. |
| C15 confirmed frontend state risk, P0 | Advisory card stores result with no request identity/generation check or reset on context changes. Workspace draft state initializes only once without a snapshot key. Same-component route/context transitions can retain prior draft/AI state. Key/reset by snapshot/team/result; ignore late responses. Validation already rejects old draft-key responses via effect cancellation; preserve that guard. |
| C16 integration gap, P0 | Original mock Snapshot needs shirt_number, short_name, expiry and observed/derived categories not all available in actual demos/domain. Do not invent shirt numbers, kickoff times, retrieval times, current formations or statistics. Permit nullable/unknown display fields, derived initials only, actual provenance categories (including synthetic). Demo context has no server snapshot TTL; do not fabricate one. |
| C17 integration gap, P0 | Backend only exposes scoped shots/quality coverage, not possession/SOT/full xG panel data. Unsupported stats remain unavailable; quality_sum is not automatically full xG without coverage checks. List/detail freshness, source update and acquisition/cache age are distinct. Show unknown source age explicitly rather than fresh by default. |
| C18 confirmed documentation defect | Frontend README's base-URL-only integration instructions and Gemini descriptions are stale. Backend API reference's early claims of no .env/runtime HTTPX, synthetic-only use and edit confirmation are superseded by later sections/code. PROGRESS lacks a migration/current frontend audit entry; Phase 4 Gemini entries and benchmark files are historical, not current Groq timing. Update active setup/handoff in implementation, retain dated historical evidence. |
| C19 missing approved capability, release blocker | PRD FR-14 P0 historical actual-continuation reveal has neither API nor UI. Checkpoint data intentionally excludes suffix. Cannot invent endpoint/future data or silently defer P0. Owner must authorize an isolated reveal slice or explicit scope revision. FR-02 observed checkpoint event timeline also lacks a normalized public event-list contract; representative simulated timeline is not observed evidence. |
| C20 evidence gap, release blocker | Real replay is ignored/local-only, not distributed in a clean checkout; provider live discovery remains partial. Real Groq schema/latency/selection quality remains unverified. Preserve these gates, do not claim mocks satisfy them. |

## Frontend interaction/state review

Match Centre: demo default, source tabs, competition/search filters, manual refresh, featured demo; skeletons, request errors, unavailable and empty/filter-empty states exist. Live/historical mock tabs are unconditionally unavailable; production adapters must use actual availability codes. Source switches reset league but retain search. Featured demo request is deduplicated when identical. No polling is implemented.

Overview: scoreboard/stat cards, provenance, lineup diagrams/lists, side selector, pending snapshot creation/retry and ineligibility UI exist. Null stats render unavailable. Refresh replaces displayed context but must never modify an already frozen branch. Actual ineligible backend context may have no checkpoint: UI must support reason-only context rather than accessing missing home/away/lineup fields. Starting shape and unknown current shape must be distinct; shirt number is absent in backend contracts.

Sandbox: catalogue/snapshot loading/error/expiry, manual formation controls, six discrete tactics, player click/drag/drop/swap selector, instruction popovers, original-view toggle, full-screen pitch, reset, changed markers and debounced validation (450ms) exist. AI runs explicitly and does not disable editing. Draft/result session storage and simulation duplicate lock exist. Backend has no changes list in validation; current `current?.changes.length` assumes it. Unknown stored catalogue/old draft can cause non-null-asserted formation failures; validate/version session state before hydration. Error handling preserves a draft, but validity must be cleared when context changes or expires. Expiry HTTP410 works; upper-case backend codes should not depend on lower-case suffix matching.

Results: comparison chart and accessible table, expected metrics, scoreline lists, ledger accordion, sensitivity panel, hypothetical timeline playback, explanation action, refine/reset and methodology dialog exist. Result retrieval falls back to nonexistent server GET. Snapshot load errors are swallowed, losing side/team/expiry diagnostics; retain identity in result context. Refine/reset must target same snapshot and controlled side, and earlier results need stale labeling after edits. Current metrics color any numerical increase favorably even for opposition chances; optional presentation improvement, no numerical change.

AI card: explicit analysis/retry, loading skeleton, failure message and deterministic badge exist. No free-text prompt/apply/automatic manager. Missing actual status fields currently produce blank status text. Current render cannot expose complete actual categorized evidence/mandatory qualifications. Must retain headline, all required sections, provenance, unknowns and response metadata rather than flattening away limitations.

Methodology/hero/navigation/shared UI: generally within product scope; no authentication/fantasy/other sport/ranking/control automation found. Mock numerical model, unsupported instructions/formations and claimed synthetic strengths must be excluded from the integrated numerical path. Hero/search/filters/playback are presentation interactions; they need no new backend endpoint. Keyboard swap alternative exists; browser keyboard/mobile/drag/focus/reduced-motion and rendered accessibility were **not exercised** during this audit.

## Groq migration consistency

**Backend migration is consistent in active implementation**: GroqClient fixed chat-completions URL, bearer auth, strict schema selection, allowed GPT OSS model config, GROQ variables, success metadata `groq`, migrated tests/smoke. No active Gemini backend transport/import/config found. No new SDK was added. README, active TRD AI section, AI reference/handoff and Groq migration doc describe current provider; Phase 4 report explicitly marks old Gemini narrative historical. Example/benchmark deterministic outputs do not establish Groq success.

**Repository-wide migration is incomplete**: frontend types/client comments/AI card/README still use Gemini names. TRD retains a historical Gemini reference, not an active dependency. Preserve historical reports; repair active consumer contracts/labels in Phase 5D. This audit did not browse/reverify provider terms or model availability because it makes no new external-provider capability claim.

## Environment and lifetime

Run backend from repository root; imports retain the research kernel. Python 3.13, exact pinned runtime dependencies. Credentials stay in server process/ignored `.env`; provider key loader and AI settings read `.env` differently, while service/CORS and most provider settings use process variables. Do not assume `.env` globally configures CORS.

Proposed real client base: `http://127.0.0.1:8000/api/v1` with backend `XICRAFT_CORS_ORIGINS=http://localhost:3000` (use actual frontend origin; localhost and 127.0.0.1 differ). Default CORS permits no cross-origin browser request; configured CORS allows GET/POST and Content-Type, exposes simulation ID. No proxy currently exists. `NEXT_PUBLIC_` values are build-time public configuration; never put Groq/PitchAPI keys there. Restart backend/rebuild frontend after relevant environment changes.

One backend worker: snapshots default 128/7200s, AI retained results 128/7200s; eviction/restart may invalidate earlier IDs, including cached AI. No client history promise across sessions/workers. Body64KiB, simulation concurrency2, bounded runs; AI default15s shared deadline, <=one retry, process-local six-attempt budget and restrictive external-evidence eligibility. Provider-backed contexts always local deterministic summaries; exact authored demos alone qualify externally. Status configured does not authorize spending or certify health. Public rate protection/HTTPS/resource budgets remain release work.

## Executed verification

Environment: Windows PowerShell, Node v24.18.0/npm11.6.2; existing Python virtual environment. Commands ran from root unless frontend cwd stated.

| Command/check | Actual result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` | **212 tests, zero skips, OK, 20.726s**. Existing Starlette TestClient/HTTPX deprecation warning. Includes feasibility and production suites, no authenticated provider smoke. |
| `.venv/Scripts/python.exe -m pip check` | No broken requirements. |
| Frontend initial `npm.cmd run lint`, `run typecheck`, `test`, `run build` | Each unavailable because node_modules absent (eslint/tsc/vitest/next unrecognized). Not test assertion failures. |
| `npm.cmd ci --ignore-scripts --no-audit --no-fund` | First sandbox attempt failed npm-cache EPERM. Approved elevated retry succeeded: 609 packages in 2m. Existing ESLint10 peer ranges of import/react/jsx-a11y plugins warn; no manifest/lock edits or forced upgrades. |
| Frontend `npm.cmd run lint` | Passed. |
| Frontend `npm.cmd run typecheck` before Next generation | Failed: 5 missing generated RouteContext/LayoutProps/PageProps references. |
| Frontend `npm.cmd test` | **3 files, 24 tests passed**, 615ms. Vite config CommonJS/native-loader future warning. Only client/manual-helper/mock-engine tests, not actual API compatibility. |
| Frontend `npm.cmd run build` | Passed; compiled8.7s, TypeScript8.5s; seven static pages generated. External parent bun.lock ignored warning. No dependency/config/source correction needed. |
| Frontend `npm.cmd run typecheck` after build | Passed. Next bundled docs confirm `next typegen` before tsc is the minimal clean-checkout sequence; no production app type defect established by initial failure. |
| In-process offline FastAPI probe | 16 documented operations, health/demos/status200, disabled live availability200, deliberately empty replay inventory200; valid demo validation200; simulation200 with retained-result header; diagnosis/explanation200 deterministic/disabled; malformed provisional simulation422; three provisional GET404; configured CORS preflight200. |
| Both-side no-change probe | Aster and Birch, S02, 100 runs/seed20261205: baseline exactly equals alternative; all delta_pp zero. Full suite separately tests default/reference parity and richer invariants. |
| Production frontend local HTTP smoke | `npm.cmd run start -- --hostname 127.0.0.1 --port 3105`; ready449ms. Root and match/sandbox/result HTML200; mock demo/live/historical/catalogue/status GET200; snapshot201, validation200/true, simulation201, result GET200, diagnosis/explanation200 deterministic_fallback. Injected empty200/empty, error503/provider_unavailable, stale200/ok (stale marker), AI error503. Server stopped after probe. This verifies server routes/mock HTTP behavior, not client hydration, visual UX or FastAPI integration. |

One exploratory probe correctly received422 when seed/runs were sent with synthetic validation, then succeeded without them. Two ancillary PowerShell inspection commands failed (incorrect bundled-doc path and unsupported `Get-Date -AsUTC`); corrected using installed docs path and `[DateTime]::UtcNow`. These were audit tooling issues, not application failures.

No browser visual/end-to-end real integration, hosted performance/mobile/keyboard journey, fresh live acquisition, authenticated Groq request, public URL smoke or external rights verification was performed. No external service health/quality is inferred. Existing source-backed unittest cases used local retained fixtures; absence of skips does not mean a clean checkout contains distributable real replay.

## Gate and remaining decisions

Confirmed defects/gaps C01–C18 are mostly frontend adaptation/setup work and do not justify changing the numerical engine or adding backend aliases. Optional improvements: exhaustive runtime decoding, abort/timeout UX, metrics color semantics and build-warning cleanup; prioritize contract decoding/identity safety where needed for P0. No new state library or dependency is required by the proposed integration.

Blocking **release** issues: C19 historical reveal/observed timeline contract decisions, C20 permitted independent replay packaging/live coverage, real grounded Groq success/quality, public rights/hosting limits and browser acceptance. These do not block inspecting or integrating already implemented core APIs locally. Owner must explicitly approve Phase 5B and resolve any proposed scope extension; Phase 5A stops here. No P0 requirement is silently removed. See dependency gates in the implementation plan.
