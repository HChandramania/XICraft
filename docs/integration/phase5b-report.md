# Phase 5B — Core frontend/backend API integration

6 December 2026. **Implementation/offline verification PASS; CONDITIONAL GO for Phase 5C after explicit owner approval.** Browser smoke remains unverified because no browser was exposed to this session. This is not release approval. Phase 5C/5D/5E have not begun.

## Implemented scope

Replaced implicit standalone mocks with actual core FastAPI communication: source-specific discovery/detail, either-team selection, immutable checkpoint sessions, current-player lineups, server catalogue, manual tactical drafts and deterministic backend validation. Existing layouts, typography, colors, pitch SVG, animation, responsive classes, navigation and shared component styling remain. No backend application/numerical/schema/configuration changes, dependency additions, lockfile edits, secret edits, external provider calls, acquisition, paid requests, commits, pushes or deployment.

The owner's Phase 5B prompt asks for starting lineups and substitutes “where supported.” The verified API exposes the current on-pitch set, starting shape and original model plan, **not** the original starting XI list or available bench. TRD excludes manual substitutions. The integration therefore displays checkpoint players and explicit unsupported-bench/starting-XI messages rather than inventing a substitution contract or expanding scope. Real substitutions already reconstructed before the checkpoint are preserved in that frozen player set.

## Integrated endpoints and components

| Actual endpoint | Connected frontend behavior |
|---|---|
| GET `/api/v1/demo/scenarios`, GET `/api/v1/demo/scenarios/{scenario_id}` | Demo list/featured card/detail; actual S02/S04 names, scores, clock, players and original plans; explicit fictional labels. Summary hydration is bounded to the two authored scenarios. |
| GET `/api/v1/matches/live` | On-demand inventory, partial/stale/availability/error/empty states. List presence does not assert intervention eligibility; View match performs detail acquisition. No live-detail fanout or polling. |
| GET `/api/v1/matches/historical` | Local inventory and unavailable/quarantine states with public-packaging caveat and separate demo option. |
| GET `/api/v1/matches/live/{match_id}`, GET `/api/v1/matches/historical/{scenario_id}` | Source-aware detail, authoritative score/minute/teams, current players and scoped statistics/provenance; explicit ineligible reason if checkpoint absent. |
| POST `/api/v1/matches/{live|historical}/{resource_id}/snapshot` with `{}` | Freeze actual server checkpoint; side selection remains frontend context. Expected selected-team ID is checked against response. No nonexistent generic snapshot POST. |
| GET `/api/v1/snapshots/{snapshot_id}` | Restore immutable provider checkpoint. Historical resource association also checks its local scenario's provider match ID; no live acquisition. |
| GET `/api/v1/catalog/tactics` | Five templates, integer slots, WB role, six numeric controls, single compatible action/player. Coordinates scaled only for pitch display. |
| POST `/api/v1/simulations/validate` | Debounced450ms or explicit validation; exact synthetic-body versus stored-reference union, server errors/warnings, factual manual change summary. No numerical simulation. |

`/health` was used only for local readiness; no product polling or diagnostic feature added. See the [updated matrix](integration-matrix.md) for M01–08 status and the [plan handoff](phase5-implementation-plan.md) for actual session/wire APIs.

## Contract, state and resilience changes

- One existing fetch transport, now with typed decode callbacks, sanitized HTTP-envelope handling, a20-second total fetch/body-read timeout, caller cancellation, in-flight deduplication for unowned GETs and no automatic retry/fallback. Independent cancellation signals never share a cancellable fetch. Unknown successful shapes become explicit `invalid_response` errors, not render crashes.
- Wire models in `types/backend.ts` follow actual Python domain/match/catalogue/validation contracts. Structural decoders check consumed nested shapes, ranges, timestamp offsets, response identity/consistency and supported values. They do not calculate effects, simulate outcomes, infer player ability or replace authoritative `/validate` legality checks. Checkpoint objects are recursively frozen after decoding.
- Source/resource identity is encoded in match routes; a versioned sandbox session route carries source, resource, backend snapshot ID and controlled-team ID. This is a **frontend route key**, not a backend snapshot ID. `snapshot.core` retains the exact wire state, actual snapshot ID, team ID, hash and source resource for Phase5C. Next route params are decoded once by Next; extra `decodeURIComponent` was removed to avoid double-decoding valid IDs.
- Demo S02 internal ID is `S02-synthetic`; S04 is `S04-late`. Neither creates a provider registry entry or fabricated expiry. Their future diagnosis references remain `demo:S02`/`demo:S04`, to be connected in Phase5D.
- Original `TacticalConfig` maps to separate editable maps and back without snapping numeric defaults to0/.5/1. Existing `defensive_line`/`passing` presentation keys map explicitly to backend `line`/`directness`. Only catalogue actions are offered; multiple mock instruction dimensions are absent in backend mode. Supported original values between discrete suggestions get an accurately labeled original option.
- Formation choice manually triggers role-eligible slot reassignment. Compatible swaps use snapshot `eligible_positions`; impossible layouts/swaps return a clear issue without altering the draft. Server validity remains mandatory. No roster expansion or adaptive opposition. Role groups remain display metadata, not an eligibility authority or player penalty.
- Draft storage is versioned and bound to the complete frozen checkpoint plus selected-team route identity. Malformed, obsolete, different-checkpoint or cross-player state is rejected. Reset restores originals; errors preserve drafts. Workspace keys isolate team/match/snapshot changes. Query cancellation and stale-response guards protect rapid transitions; snapshot creation uses a synchronous in-flight lock and abort-on-unmount.
- Server validation warnings are strings and errors have location arrays: adapters map these for existing UI. The backend has no validation change-list; the displayed diff compares manual fields only. Synthetic validation excludes simulation-only seed/runs; provider validation sends only snapshot ID, team ID and alternative.

Unknown player shirt numbers display role codes on pitch and an unavailable label in player detail. Unsupported possession/SOT/xG remain unavailable; scoped shots preserve null versus zero. Initials are derived display labels. Starting formation is separate from unknown/assumed current formation; missing starting shape is labeled as an assumed model layout. Cache/retrieval timestamps do not establish source freshness; unknown source update time is explicit. Real replay views retain local-only/public-gate and provenance limitations.

## Mock retention and deferred controls

Default configuration uses FastAPI on local loopback; `NEXT_PUBLIC_API_BASE_URL` configures the actual API origin and `/api/v1` prefix. There is no hardcoded production URL or credential. Explicit `NEXT_PUBLIC_API_BASE_URL=/api/mock` retains the independent legacy mock route, fixtures, engine, simulation/results and advisory flow. A failed backend request never switches to it. No UI/core adapter imports mock fixture/engine modules.

Only the legacy catalogue's type coverage changed: added WB role group/empty unused WB options because existing mock shapes use FB. Mock numerical rules/engine were not edited. Shared presentation types gained nullable unknown fields/core session metadata; legacy result expiry type follows nullable snapshot expiry without changing mock runtime results. All original24 tests remain unchanged and pass.

Backend-mode simulation button is disabled with a visible pending-phase explanation. Actual simulation request/result/header handling and comparisons are deferred to Phase5C; no simulation POST was added to the core workflow. Direct results URLs display an explicit pending state rather than reviving cached mock results. The backend advisory card likewise displays Phase5D pending state, and network wrappers reject unsupported simulation/advisory calls locally. Existing legacy components still work in explicitly selected mock mode. No Groq migration/rendering implementation or real AI request occurred.

## Complete Phase 5B file list

Modified existing tracked files (earlier Phase5A changes in PROGRESS were preserved):

```text
PROGRESS.md
README.md
frontend/.env.example
frontend/README.md
frontend/app/matches/[id]/page.tsx
frontend/app/sandbox/[snapshotId]/page.tsx
frontend/components/matches/match-card.tsx
frontend/components/matches/match-centre.tsx
frontend/components/matches/match-overview.tsx
frontend/components/results/results-view.tsx
frontend/components/tactics/football-pitch.tsx
frontend/components/tactics/sandbox-view.tsx
frontend/components/tactics/team-tactics-panel.tsx
frontend/hooks/use-query.ts
frontend/lib/api/client.ts
frontend/lib/api/index.ts
frontend/lib/mock/catalogue.ts
frontend/lib/session-store.ts
frontend/lib/tactics.ts
frontend/lib/utils.ts
frontend/types/api.ts
```

Created in this phase:

```text
docs/integration/phase5b-report.md
frontend/lib/api/contracts.ts
frontend/lib/api/core.ts
frontend/types/backend.ts
frontend/tests/core-api.test.ts
frontend/tests/core-rendering.test.ts
frontend/tests/legacy-mode.test.ts
frontend/tests/core-backend.integration.ts
frontend/tests/fixtures/core-contracts.json
frontend/vitest.core-integration.config.ts
scripts/export_frontend_contracts.py
```

Updated existing, initially untracked Phase5A files: `docs/integration/integration-matrix.md`, `docs/integration/phase5-implementation-plan.md`. Preserved `docs/integration/phase5a-audit.md` unchanged. The new fixture is an independently authored fictional Python-model export, including fictional provider-shaped state; **no acquired replay/raw provider content** was copied into tests or versioned artifacts. Export/check script performs no network request. Backend application, numerical kernel, existing backend/frontend test files, dependency manifests and lockfiles are unchanged. Generated Next/type/build caches are ignored.

## Executed verification and baseline comparison

Windows PowerShell; Python3.13.15, Node24.18.0/npm11.6.2. Existing installed dependencies reused, no install in Phase5B. Root cwd for Python commands; `frontend/` cwd for npm commands.

| Command/check | Actual result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` | **212 tests, zero skips, OK,15.686s**. Same212 as Phase5A; numerical/parity/leakage/provider/AI regressions retained. |
| `.venv/Scripts/python.exe -m pip check` | `No broken requirements found.` |
| `.venv/Scripts/python.exe -B scripts/export_frontend_contracts.py` then `... --check` | Fictional fixtures exported; check: `Frontend fixtures match current backend models; no external requests`. |
| `npm.cmd test` | **6 files,62 tests passed, zero skips,4.24s** final run. Original24 unchanged;38 new core/transport/session/component/explicit-mock checks. |
| `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` | **1 file,3 tests passed, zero skips,861ms** final actual HTTP smoke. Separate opt-in suite; not counted as ordinary unit coverage. |
| `npm.cmd run lint` | Passed; final run no diagnostics. |
| `npm.cmd run build` | Passed; compile2.2s, TypeScript8.3s,7static pages generated753ms. Existing Next Cache Components/partial-prefetch configuration retained. |
| `npm.cmd run typecheck` after build | Passed. |
| `git diff --check`, `git diff --cached --check` | Passed; no index modification/commit. |

Existing warnings: Starlette TestClient/HTTPX deprecation, Vite config native-loader/CommonJS future warning and Next ignoring an unrelated parent bun.lock. No unrelated upgrades were introduced. During development, typecheck caught missing WB legacy type coverage/nullable expiry and new-test generic Set/fixture typing errors; these were fixed without weakening tests. New tests also caught a mistaken S02 internal ID and an incomplete test `window.location` stub needed by Next Image; corrected fixtures/stubs, retained the intended assertions. A temporary unused test-argument lint warning was removed. No unresolved failing check remains in the executed scope.

The complete backend suite naturally runs existing numerical simulations as regressions. This does not mean Phase5C UI execution was implemented or smoke-tested. The additional core HTTP suite never calls `/simulations` or AI endpoints; it calls only discovery/detail/snapshot/catalogue/validation.

### Actual local HTTP smoke

Backend launched with:

```powershell
$env:PITCHAPI_ENABLED='false'
$env:AI_ENABLED='false'
$env:XICRAFT_CORS_ORIGINS='http://127.0.0.1:3105,http://localhost:3105'
.venv/Scripts/python.exe -B -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8105 --workers 1
```

Frontend checks/build and optional smoke used:

```powershell
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8105/api/v1'
$env:XICRAFT_CORE_SMOKE_AUTHORIZED='offline'
npm.cmd exec -- vitest run --config vitest.core-integration.config.ts
```

Both S02/S04, either team: discover→detail→initialize→recover session→original-plan round trip→original/modified validation all passed against real FastAPI. Identity/snapshot content remained unchanged. Disabled live inventory explicitly unavailable. Local historical inventory was `AVAILABLE`, count1; the existing ignored bundle completed stored-snapshot initialization/retrieval/validation with live disabled. No bundle copied or transformed. Clean checkout still cannot claim independent real replay until a permitted bundle is installed.

Production frontend launched via `npm.cmd run start -- --hostname 127.0.0.1 --port 3105`, ready511ms. Root and encoded match/sandbox HTML returned200; actual backend CORS preflight for validation returned200. These are HTTP/server checks, not proof of client hydration, visual fidelity or browser behavior. Test servers were stopped after verification.

### Browser and rendering evidence

Browser attempt: `cua.getState()` returned no browsers/apps; `cua.createBrowserTab("iab",...)` returned **“Browser is not available: iab.”** Therefore no screenshot, browser click journey, mobile viewport, keyboard/touch/focus/reduced-motion or client-hydration pass is claimed. No alternate browser automation technology or new dependency was introduced around that limitation.

Seven server-rendered component tests verify initial loading, checkpoint lineup names/current-shape/bench labels, unverified-but-viewable eligibility, selected-team eleven pitch markers and unavailable shirt numbers, exact original0.37 control display, warnings/error content and cached-mock-result exclusion. Transport tests verify timeout, malformed success/error bodies, uppercase expiry and cancellation isolation. These are useful checks, **not substitutes for the pending browser journey**. Responsive classes/design preserved by source diff; visual preservation is not screenshot-certified.

## Acceptance and remaining gates

| Phase5B criterion | Evidence/status |
|---|---|
| Core communication uses actual contracts, not silent mocks | PASS: typed decoders/adapters, real HTTP smoke, default backend and no-fallback tests. |
| Supported discovery/initialization | PASS locally: real demos/replay, disabled live availability; successful live acquisition fixture-tested only. |
| Selected match/team/snapshot consistency | PASS tested: source/resource/ID/side isolation, restore, expected-team checks, stale cancellation. |
| Supported lineups/tactical state | PASS tested: actual current players/eligibility/templates/actions, exact numeric round trip and backend legality. Bench/original XI unavailable explicitly. |
| Immutable originals/fixed opposition | PASS: recursively frozen source, separate draft maps, unchanged-state assertions; backend212 regressions. |
| Regression/static checks | PASS:212 backend,62 unit/component +3 actual HTTP smoke, lint/build/post-build types. No deleted/skipped/weakened existing tests. |
| Design | Existing component styling/layout/animation/responsive structure preserved; limited data-label/control changes documented. Browser visual/mobile verification pending. |
| Deferred controls clear | PASS: backend-mode simulation/results and AI explicitly pending; explicit legacy mode retained. |

Unavoidable visual/content changes: role markers instead of absent shirt numbers; actual five formations/actions/control labels instead of unsupported mock options; exact original numeric option; unavailable/unknown/provenance/current-versus-starting labels; explicit bench and pending integration messages. No redesign, colors/fonts/CSS/assets/navigation layout replacement.

Remaining work: actual simulation/result/header lifecycle and no-change execution UI (Phase5C), actual Groq/categorized fallback advisory (Phase5D), browser/mobile/keyboard/full E2E acceptance (Phase5E). Actual-continuation reveal FR-14 and observed-prefix timeline FR-02 lack backend contracts and require an explicit owner decision before adding capabilities or changing P0 scope. Partial live discovery, public replay/rights packaging, external-processing restrictions, genuine unpaid Groq schema/quality/latency and public resource/hosting controls remain release gates. External providers were not revalidated here. No public URL/hosted SLA claim.

**Verdict: CONDITIONAL GO for Phase5C after explicit owner approval.** Core contract readiness is verified; browser acceptance and inherited release blockers remain explicit. No material backend architectural change was required. Stop after Phase5B report; do not automatically proceed.
