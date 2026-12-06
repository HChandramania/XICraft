# XICraft Football — Frontend

**Same match. Your tactics. A different story.**

Phase 5C connects Match Centre → Match Overview → Take Control → Tactical Sandbox → backend validation → simulation → results → refine/reset. Baseline and alternative come from one actual backend request. Phase 5D adds manual checkpoint diagnosis and trusted-result explanation with Groq/deterministic attribution. Existing visual design is retained; Phase 5E verifies local desktop/mobile/tablet/keyboard Chrome journeys; public deployment remains NO-GO pending the documented P0 blockers.

## Run it

From the repository root, start the backend in a separate terminal:

```powershell
$env:PITCHAPI_ENABLED='false'
$env:AI_ENABLED='false'
$env:XICRAFT_CORS_ORIGINS='http://localhost:3000'
.venv/Scripts/python.exe -B -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8000 --workers 1
```

Then in `frontend/`:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8000/api/v1'
npm.cmd run dev
```

Open `http://localhost:3000`. API base defaults to that local backend URL; configure the actual API origin/path for other environments. `NEXT_PUBLIC_` configuration is public and embedded at build time: restart dev or rebuild after changes. Never place provider/Groq credentials in frontend variables. Backend CORS must match the exact browser origin; `localhost` and `127.0.0.1` are different origins. Service CORS reads process environment, not the root `.env` file.

The backend's S02/S04 demos work without credentials. Live discovery returns availability/partial-coverage states; no silent fallback to mock data occurs. Keep acquisition disabled unless explicitly authorized. Existing permitted local-only replay bundles can be used locally without live credentials; clean checkouts report replay unavailable. This phase adds no real-data packaging, actual-result reveal, observed-event API, or public-use permission.

The backend exposes current on-pitch players, reported starting shape where available, unknown/assumed current shape, role eligibility and original model plan. It does **not** expose original starting XI lists, bench substitutes, shirt numbers, player ratings, or a manual substitution API. Unsupported values remain unavailable. Manual editing retains the frozen eleven players and fixed opposition policy.

To opt into the retained standalone **legacy mock workflow**, explicitly set `NEXT_PUBLIC_API_BASE_URL=/api/mock` and restart/rebuild. Its fictional clubs, independent mock engine/results and old advisory panels remain isolated from backend mode; they do not demonstrate real numerical/AI integration.

## Checks

```powershell
npm.cmd exec -- next typegen
npm.cmd run typecheck
npm.cmd test
npm.cmd run lint
npm.cmd run build
npm.cmd run typecheck
```

`next typegen` is required before standalone tsc in a clean checkout; dev/build also generate route helper types. `tests/fixtures/core-contracts.json` contains only independently authored fictional Python-model exports. From root, `.venv/Scripts/python.exe -B scripts/export_frontend_contracts.py --check` verifies them (omit `--check` to regenerate intentionally).

Optional actual FastAPI core/simulation smoke, after starting the offline backend above (local numerical simulations; no external AI or live acquisition):

```powershell
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8000/api/v1'
$env:XICRAFT_CORE_SMOKE_AUTHORIZED='offline'
npm.cmd exec -- vitest run --config vitest.core-integration.config.ts
```

This separate suite validates both demos/either team, no-change equality, altered plans, fixed opposition, reproducibility, disabled live acquisition and an installed local replay when available. It is not included in ordinary unit discovery or a browser/end-to-end release claim. See [Phase 5C report](../docs/integration/phase5c-report.md).

## Simulation lifecycle

Run simulation is explicit and requires a currently validated draft; no-change runs are allowed. The backend owns baseline, alternative, probabilities, deltas, expected metrics, ledger, sensitivity and representative timeline. The UI sends the selected team and actual snapshot reference (or authored demo body), with seed20261205/runs2000. No client numerical model or baseline override is used.

Completed comparisons retain full server JSON plus `X-XICraft-Simulation-Id` for later advisory integration. Up to eight comparisons are kept per API origin in browser session storage, with a page-lifetime memory fallback if storage fails. There is no backend GET-result endpoint or persistent history. Old comparisons remain tied to their submitted tactics and are labeled stale after editing/reset; switching comparisons never applies tactics or reruns the engine. A new tab/session, eviction or unavailable storage can lose results on reload. Server references can independently expire or disappear on restart.

Scores always use returned team order; win/draw/loss use the controlled team. Probabilities0–1 display as percentages; returned differences already use percentage points. Analytical sensitivity and Monte Carlo error are separate. The timeline is alternative representative run0, not actual match events or a selected forecast. Starting goals are retained. Native ledger log/logit terms are not percentages. Source content hashes and simulation hashes use different Unicode serialization and are retained separately.

Simulation failures preserve manual drafts and earlier results. No automatic retry or mock fallback occurs. Missing result-reference headers leave numerical results usable but make later AI explanation unavailable; configure exact-origin CORS so the backend's exposed header is visible. Actual historical reveal remains unavailable; no future real result is included in checkpoint data.

## Exercising UI states (mock only)

Add `?mock=<scenario>` to a URL: `empty`, `error`, `stale`, `slow` or `ai_error`. The Live and Historical tabs show their gated "unavailable" states by default. To see an expired snapshot, open a sandbox URL whose timestamp is more than 2 hours old.

## Structure

| Path | Purpose |
| --- | --- |
| `types/backend.ts` | Core wire types from actual Python domain/catalogue/match/validation contracts. |
| `types/simulation.ts` | Actual backend simulation result wire contract. |
| `types/api.ts` | Shared presentation models with retained full backend results; real advisory contracts live separately in `types/advisory.ts`; flat AI models serve standalone mock mode only. |
| `lib/api/` | Single transport, structural response decoding, core adapters, 20-second request/body timeout, cancellation and explicit mock dispatch. |
| `lib/mock/` | Synthetic catalogue, fixtures and a deterministic stand-in engine. Used only by the mock route handler. |
| `lib/tactics.ts` | Draft editing: deterministic formation reassignment, swaps, instruction compatibility. Does no outcome modelling. |
| `lib/simulation-store.ts` | Bounded completed comparisons scoped to API origin and selected snapshot/team, with stale checks and no network retrieval. |
| `components/matches` | Hero, Match Centre, match cards, overview (scoreboard, stats, provenance, team selector, lineups). |
| `components/tactics` | Sandbox layout, SVG pitch with player markers and instruction popovers, team tactics, validation, action bar. |
| `components/results` | Outcome comparison (Recharts), metrics, scorelines, rule ledger, sensitivity, hypothetical timeline. |
| `components/ai` | Read-only grounded backend panels plus isolated legacy mock panels. |

## Product boundaries enforced in the UI

- All tactical changes are manual. There is no chat input, no free-form prompt and no "apply AI changes" action. AI runs only when you explicitly ask for it and never blocks editing or simulation.
- The opposition is read-only. Snapshots are immutable, and refining always runs against the same snapshot.
- Missing statistics display as unavailable, never as zero. Synthetic and hypothetical content is labelled wherever it appears.
- The frontend does no outcome calculations. Every number on the results screen comes from the backend response.
- Team identity uses neutral initials: no club crests and no player images.

## Assets


## Read-only advisory (Phase 5D)

With `AI_ENABLED=false`, manual **Diagnose checkpoint** / **Explain this result** requests return labelled deterministic summaries. Status reads never invoke Groq. Diagnosis is for the original checkpoint and selected team; edited tactics are not assessed. Explanation refers to one retained server result, and new requests are disabled while the draft differs. Missing/expired references never trigger simulation automatically. AI failure does not block editing or numerical results.

For an authorized unpaid Groq project, configure server-only `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-20b`, `AI_ENABLED=true` and `AI_FREE_TIER_CONFIRMED=true`; restart the backend. Do not infer unpaid access from possessing a key. Exact authored fictional demos alone qualify for external processing; live/replay/arbitrary client snapshots remain local deterministic summaries. Keep credentials out of `NEXT_PUBLIC_` variables. Backend cache, shared deadline, concurrency and request budgets remain authoritative.

The bounded genuine smoke has already succeeded with two requests. To reproduce only when necessary and authorized, from the repository root run `.venv/Scripts/python.exe -B scripts/smoke_advisory.py --authorized-phase5d` with those process flags. It shares the migration's persisted six-attempt lifetime ledger and permits at most two attempts per invocation, with no retry. Never reset its ledger to bypass limits. Production defaults and ignored `.env` were not changed.

Offline advisory fixtures: `.venv/Scripts/python.exe -B scripts/export_advisory_contracts.py --check`. `tests/fixtures/advisory-contracts.json` marks provider-source cases as controlled test doubles; `groq-advisory-smoke.json` separately records the two genuine authored-synthetic results and available token/latency measurements. The optional FastAPI integration suite now covers all three advisory routes with AI/live acquisition disabled. See [Phase 5D report](../docs/integration/phase5d-report.md).

### Hero media policy (Phase 5E owner revision)

The existing photo/video have unverified publication rights and are excluded from public assets and production serving. Their original bytes are preserved only under ignored `data/unapproved/phase5e-media/`. The hero and inner-page glow now use an original CSS/SVG football-pitch backdrop; layout, typography, colours and navigation are retained. No external media URL, video download, image optimizer or `NEXT_PUBLIC_HERO_VIDEO_BASE` is used. See [media remediation](../docs/integration/media-remediation.md). Do not reintroduce media without source/license evidence. Existing Git history still needs an owner decision before any public repository publication; history was not rewritten.

## Phase 5E acceptance

The real production frontend/FastAPI journey is verified in Chrome at360x800,768x1024,1280x900 and1440x1000, including keyboard focus, touch player selection, repeat/reset, strict probability/pp display, stale/cancel/duplicate guards and controlled failures. These are local emulated-viewport browser results, not physical-device/formal-accessibility or hosted-SLA certification. See the [browser setup/checklist](../docs/integration/manual-browser-checklist.md), [acceptance matrix](../docs/integration/acceptance-matrix.md) and [release blockers](../docs/integration/release-blockers.md).

Current independent suites:212 backend tests,111 frontend tests,15 actual loopback HTTP tests and8 browser cases. Install only the pinned browser-test package under ignored tmp as documented; application dependencies/lockfiles are unchanged. Public deployment is not approved; actual reveal/observed-event contracts and public real replay remain incomplete. No additional genuine Groq request was needed after Phase5D.

## Formation extension (after Phase5E)

3-4-2-1 is now included in the real backend catalogue and pitch editor. It has3CB,2WB,2CM,2AM,1ST plusGK, using existing roles/rules and strict eligibility. Markers without shirt numbers show the assigned slot role; the player editor retains original-role versus assigned-role labels. The original/read-only pitch view also has a role fallback rather than blank markers. Actual current formation is still not inferred from a starting shape.

The updated frontend accepts either the complete original catalogue or its known extension while the backend is restarted, and continues to reject missing/unknown templates. Once the backend serves the extension, it appears automatically in the existing Formation dropdown. Restart the backend and refresh/restart the frontend if it is not using dev hot reload. See [tests/provenance/remaining live-match blocker](../docs/backend/formation-extension.md).

## Live-list clocks and unsupported periods

Live discovery shows provider-reported clock values even when a fixture cannot support the regulation-only engine (for example ET2/minute92). Such cards show an explicit unavailable reason; one unsupported fixture no longer makes the entire inventory fail decoding. Supported regulation fixtures in the same inventory remain viewable for a detailed eligibility check. No source minute is clamped or converted into a valid snapshot. MatchState and backend regulation/freshness/lineup/event-order validation are unchanged. See [live-list fix](../docs/frontend/live-list-clock-fix.md).


Live match details can now open as a labelled read-only provider report when simulation eligibility fails, if the backend supplies validated overview facts. Stale/unknown freshness and the rejection reason remain visible; control stays disabled. Starting names are never presented as the current XI. Restart both local services to load this additive backend/frontend contract. See [read-only overview](../docs/frontend/live-read-only-overview.md).


Live match pages map provider-reported possession, shots, shots on target and xG for each selected fixture, including read-only contexts. Real zeros remain zero; missing or invalid values stay unavailable. Reported aggregate xG remains display-only. Both backend and frontend must load the updated code; no extra provider requests are required. See [reported statistics](../docs/frontend/live-reported-statistics.md).
