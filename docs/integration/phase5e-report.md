# Phase 5E - End-to-end acceptance and release blocker resolution

Recorded UTC: 2026-12-06T13:09:13Z. Owner authorized Phase5E only, then confirmed hero-media rights unverified and directed an original/cleared minimal replacement without unrelated redesign. This phase includes no Phase6, deployment, commit, push, Git history rewrite, numerical change or new application dependency.

## Executive result

**NO-GO for Phase6 production deployment.** The supported local user journey now passes genuine desktop/mobile/tablet/keyboard Chrome acceptance, actual frontend-FastAPI HTTP communication and all regressions. Targeted navigation, retained-state, accessibility, wrapping and media-publication defects were resolved. Original P0 historical reveal, observed-prefix event contract, distributable real replay, publication-policy and public resource/hosting prerequisites remain unresolved. No requirement was silently removed. [Acceptance matrix](acceptance-matrix.md) records all FR/NFR statuses; [release blockers](release-blockers.md) records exact decisions/prerequisites; [manual browser checklist](manual-browser-checklist.md) is reproducible.

Final independent suites: **212 backend tests;111 frontend tests;15 actual HTTP integration tests;8 genuine browser cases**, all passing with zero skips. These counts describe separate suites/methods, not a combined count of unique requirements. Phase5D baseline212/108/11 is preserved; three focused frontend regressions and four additional actual HTTP tests were added. No existing test was deleted, skipped or weakened.

## Runtime and browser infrastructure

Real Uvicorn ran on127.0.0.1:8105, Next production build on127.0.0.1:3105. Exact root commands:

```powershell
$env:PITCHAPI_ENABLED='false'
$env:AI_ENABLED='false'
$env:XICRAFT_CORS_ORIGINS='http://127.0.0.1:3105,http://localhost:3105'
.venv/Scripts/python.exe -B -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8105 --workers 1
```

```powershell
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8105/api/v1'
npm.cmd run build --prefix frontend
npm.cmd run typecheck --prefix frontend
npm.cmd run start --prefix frontend -- --hostname 127.0.0.1 --port 3105
```

Final Next startup ready1019ms; earlier startup samples varied. Actual `/health`200, AI status disabled, live unavailable, exact-origin CORS preflight200/exposed simulation header, unapproved-origin preflight400, strict input422 and actual-body-limit413 were verified. `/health` is liveness/version information, not provider health. Missing/disabled optional provider/AI does not prevent startup, demos, installed local replay or simulation. Provider flags/replay/CORS/simulation settings read process environment; only its key additionally reads root `.env`. AI settings support the existing `.env` reader with process precedence. `.env.example` now clarifies this distinction; no actual secret or ignored `.env` was edited. API origin is build-time public configuration, verified in browser network traffic.

CUA inventory still returned no browsers. Phase5E explicitly permitted an isolated testing remedy: installed Chrome158.0.8127.91, Node24.11.0 and pinned `playwright-core@1.65.2` installed under ignored `tmp/phase5e/browser-tools`. The initial npm query hit sandbox cache EPERM; approved elevated query/install succeeded. No browser download, application package/lock change or persistent personal browser profile. This is genuine Chrome rendering/interaction via a fresh isolated profile, not SSR or TestClient evidence. The harness rejects non-loopback targets, verifies AI/acquisition disabled and blocks every other browser origin.

Command `node scripts/browser_acceptance.mjs --offline` passed all8 cases in the final run, recorded at 2026-12-06T13:01:52.983Z:

| Evidence | Browser case / viewport | Actual scope |
|---|---|---|
| B1 | desktop-journey,1440x1000 | Full Aster/S02 journey, actual comparisons/explanations/reset and other team/S04. |
| B2 | mobile-journey,360x800/touch | Full Birch/S02 journey, opposite-side mapping, tap player editor and stacked panels. |
| B3 | tablet-journey,768x1024/touch | Full journey, touch selection, original and modified plans, provenance expansion. |
| B4 | keyboard,1280x900 | Tab/Enter/Space team entry, named slider Home/End, formation dropdown, player editor, modal containment/Escape/restore, visible focus and simulation activation. |
| B5 | failures-and-isolation | Controlled backend outage/retry,503 preserving draft, malformed advice/retry, successful AI-independent simulation, reload, rapid submission lock, disabled pending controls/reset, navigation cancellation and other-team isolation. |
| B6 | discovery-and-invalid-routes,360x800 | Disabled live, installed local historical actual HTTP workflow, empty authored inventory, invalid match/session and unavailable comparison. |
| B7 | controlled-advisory-failures | Six actual-offline-API fixture responses rendered through network interception, never genuine external failure calls. |
| B8 | lineup-and-pending-advisory | Ineligible GK swap rejected, legal CB swap conserves11 identities, rapid advice guard, reset while checkpoint advice pending, abort/late-response isolation and Birch diagnosis. |

The three primary journeys assert no document overflow and no clipped visible advisory paragraphs, including expanded long metadata IDs. Browser comparison tables and percentage-point displays reconcile to actual received engine responses at display precision for both teams. Screenshots were inspected visually: final original-CSS hero, desktop sandbox/results and360px/768px pitch/results preserve the established layout/typography/colours. Nine final screenshots are in ignored `tmp/phase5e/browser/{desktop,mobile,tablet}-journey-{home,sandbox,results}.png`. No restricted real replay screenshot is published. Results/network diagnostics are in ignored `tmp/phase5e/browser/results.json`; SHA256 `857c88914bdc6596a6eee8808615ee75d723485b0a21c6c13d54cdca062eb386`.

Final primary/keyboard/discovery/lineup cases had no console errors, uncaught page exceptions, unexpected failed HTTP response or external-origin request. B5 records deliberately injected connection-refused/503 responses; cancellation tests record expected aborts. Controlled failures are not spontaneous production errors. The old optional WebM404 disappeared after media remediation. All three local test servers were stopped; listener check reported0 on3105/8105/8106.

## Core journey results (Phase5E steps)

| Step | Actual result |
|---|---|
| 1 Open app | PASS real production root, hydration and source controls. |
| 2 Discover matches | PASS explicitly labelled S02/S04 and installed-local replay; disabled-live/empty states honest. Fresh live-provider browsing UNVERIFIED. |
| 3 Select match | PASS after encoded-route fix, including direct invalid-link errors. |
| 4 Select either team | PASS Aster/Birch; actual controlled-team IDs retained. |
| 5 Initialize session | PASS original checkpoint/source/team identities and current11 retained. |
| 6 Situation/lineup | PASS supported fields/missingness; observed-event timeline remains BLOCKED FR-02. |
| 7 Diagnosis | PASS manual correct-team checkpoint scope and deterministic source; genuine5D evidence reused. |
| 8 Tactical instructions | PASS bounded width/tempo and role-compatible player action. |
| 9 Formation/lineup | PASS original plus alternate templates, legal CB swap and invalid-role rejection. |
| 10 Substitutions | NOT APPLICABLE: no bench API/data; current-player reassignment only, explicitly labelled. |
| 11 Simulate | PASS actual original/alternative pair, no-change equality, repeated execution and immutable opponent. |
| 12 Compare | PASS actual probability table/pp versus received wire, uncertainty/units and representative timeline labels. |
| 13 Explain | PASS server header only, correct snapshot/team/result, all limitations, accurate fallback; stale requests blocked. |
| 14 Reset | PASS return from results restores original draft and allows no-change comparison. |
| 15 Independent scenario | PASS S04 initialization without old-team advice/results as current. |
| 16 Switch match/team | PASS either team and pending-navigation transitions. |
| 17 Isolation | PASS visible state, cancellation/late response and immutable completed comparison. Hidden Activity DOM is not considered displayed advice. |

## Confirmed defects and minimal fixes

1. **P0 encoded route identity**: actual Next flight props contained the percent-encoded JSON key, contradicting the earlier Phase5B assumption of decoded params. `core.ts` now decodes only the outer encoded-array form once, preserving literal percent sequences inside IDs; malformed/double-encoded identifiers still reject. No backend alias or contract change.
2. **P0 retained busy/draft state**: Cache Components use React Activity; pages are hidden rather than unmounted. Simulation and Take-control success paths left pending flags set; returning to the preserved page blocked further work. Request-owned state/locks clear in finally on success/error/cancellation. Fresh sandbox navigation keys Workspace with documented `bfcacheId` so reset/completed-list/draft initialization re-read session storage, while normal back/forward preservation remains available. No full reload or global cache disable.
3. **P1 slider semantics**: wrapper applied labels/value text to root only. Forward them to interactive thumb; keyboard tests find/operate every named control correctly.
4. **P1 modal focus**: manual full-screen portal declared modal semantics without receiving/trapping/restoring focus. Existing Radix Dialog now provides these behaviours, transient state closes when Activity hides, and nested player editor Escape stays scoped. No new dependency or layout redesign.
5. **P1 metadata clipping**: long simulation/evidence IDs clipped inside a narrow desktop panel despite no document overflow. Apply metadata wrapping; paragraph-level overflow checks now cover it.
6. **Owner-confirmed P0 publication media issue**: original photo/video publication rights unverified. Original CSS/SVG pitch replaces only backdrop media, preserving hero structure and inner-page glow. Old public files moved to ignored holding with matching phase-start SHA256; checked generated build/image cache removed before clean rebuild. Old paths404, no image/video requests or old media URLs in browser JS. Original user files are preserved locally. Prior Git history still contains binaries and was not rewritten. Full issue/replacement/alternatives are separately recorded in [media remediation](media-remediation.md).

Every application modification is tied to one of these defects or the owner's media instruction. Browser/contract regressions cover the changed behaviour. Earlier phase reports remain unchanged; current docs supersede the mistaken route/browser/media assumptions rather than rewriting history.

## Historical replay, rights and availability

Current installed ignored PitchAPI replay inventory AVAILABLE,count1: existing Universitario-Sport Huancayo halftime checkpoint, source `m_1zqjaw`, prepared with `replay-bundle-v1`/`pitchapi-checkpoint-v1`. Actual browser/HTTP original/alternative/advice flows work without acquisition. The bundle stores checkpoint-only state, no actual continuation; integrity/prefix/future-mutation tests remain passing. Displayed replay is local-only, never a public licensed-bundle claim.

A second actual Uvicorn process on8106 used `XICRAFT_REPLAY_DIRECTORY=tmp/phase5e/empty-replays`, acquisition/AI disabled. `/health`200; historical inventory HISTORICAL_BUNDLE_UNAVAILABLE,count0; demos200,count2; live provider unavailable; AI disabled. This demonstrates an explicit clean-checkout gap, not a hidden synthetic substitute. No reveal handler/continuation contract or normalized observed-prefix event list exists. Those require owner-scoped implementation/decisions, not fabricated data or silent P0 removal.

[PitchAPI terms](https://pitchapi.dev/terms) were rechecked, still29 November2026; provider-level reuse permission remains established. Independent upstream evidence and public replay approval are separate unresolved policy matters. No new acquisition, packaging, redistribution or provider-data AI processing occurred. Media artifact inclusion is now resolved, but public repository/history publication requires the separate owner decision in RB04. No scraping, new provider or unapproved rights inference.

Fresh live availability is explicitly UNVERIFIED in5E; disabled/empty/error behaviour and previous Phase2 genuine evidence are distinguished. The known partial current-day/five-candidate discovery remains honest and is not a global no-live claim. Existing persistent match-provider ledger stayed21/30; Groq ledger stayed2/6. **Zero additional Groq or PitchAPI requests** in this phase; registry/docs/dependency lookups are separate from provider acquisition.

## AI integrity and tactical review

Reused Phase5D's two genuine accepted `openai/gpt-oss-20b` selections: diagnosis1253.05ms/1624tokens and explanation1326.84ms/1560tokens, both `groq`,fallback=false. No further genuine request was necessary to verify deterministic transport/UI acceptance. Actual browser diagnosis/explanation used trusted Uvicorn evidence and visibly labelled deterministic summaries with AI disabled. Controlled timeout/rate-limit/provider-error/malformed/unsupported-E999/missing-credential fixtures remain explicitly test doubles; existing backend tests independently verify their semantic fallback production paths.

Trailing and leading checkpoint advice, attacking and defensive altered plans, preserved negative width result and uncertainty were reviewed using existing authored actual-engine fixtures. The genuine width example retains analytical win delta-0.043697pp while sampled W/D/L remain equal; advice never turns that into a guaranteed improvement. Attacking opportunities trade off chance quality/exposure; defensive cover can sacrifice attacking access while trailing. Model-derived resource/profile assumptions and missing current-formation/player-performance evidence remain labelled. Selection is constrained/generic, not unrestricted football expertise; broader genuine relevance, fan clarity and human study remain unverified. AI never mutates state, runs simulation, edits coefficients or sends source-backed content externally.

## Local performance and request observations

Final fresh-profile timings, including browser navigation/automation/screenshot overhead, on already-running local services; not hosted/cold-start/SLA or human time-to-first-simulation evidence:

| Journey | Root/discovery ready | Root to validated sandbox | Original click to checked results | Modified click to checked results |
|---|---|---|---|---|
| desktop-journey | 779.66ms | 4079.83ms | 795.11ms | 618.62ms |
| mobile-journey | 767.70ms | 2964.50ms | 771.42ms | 541.24ms |
| tablet-journey | 495.94ms | 2604.83ms | 781.74ms | 589.76ms |

Network request durations from the first three browser cases (request start through response completion; small local samples, not a load test):

| Endpoint suffix | Samples | Min/median/max |
|---|---|---|
| `/demo/scenarios` | 12 | 18.58/26.31/39.67ms |
| `/catalog/tactics` | 15 | 9.72/14.65/26.10ms |
| `/ai/status` | 27 | 5.30/7.12/22.41ms |
| `/simulations/validate` | 27 | 8.81/11.04/19.31ms |
| `/ai/diagnose` | 3 | 8.89/10.70/14.48ms |
| `/ai/explain` | 6 | 10.58/11.25/13.58ms |
| `/simulations` | 9 | 122.14/162.39/206.56ms |

Each primary journey sends exactly one manual diagnosis, two manual explanations and three explicit simulations (original, modified, reset). No slider/form/clock render triggers AI or simulation. Separate featured/list requests account for two inexpensive demo-list GETs per root load; catalogue/status reread after navigation is bounded internal traffic, not external provider usage. Pending duplicate simulation/advice is blocked. Standard backend access logs contain method/path/status, not keys or raw request payload; no production console exception was observed.

## Security, dependencies and preservation

Current candidate files and generated browser JS contain neither configured Groq/PitchAPI credential. Tracked/history inspection scanned296 historical blobs for both known current values plus selected high-confidence key/private-key patterns; no matches or tracked secret `.env`. This bounded scan is not proof that every unknown credential is absent. No rotation incident was found or claimed; no history rewrite. `.gitignore` excludes secret files, tmp/tooling/cache, raw/unapproved data and local media holding. Safe examples contain placeholders; no server key crosses the browser boundary.

Actual body/run limits, invalid tactics/AI-field rejection, wrong-origin CORS and server-reference handling pass. Public per-client/account-wide work/spend protection remains unresolved; process caps alone do not prevent restart/multi-worker abuse. No auth/database/gateway was added without an approved public topology. `npm audit --prefix frontend --json` reports0 advisories across the current609-package dependency tree; `.venv/Scripts/python.exe -m pip check` reports no broken requirements (consistency check, not Python vulnerability certification). No app dependency/lock update, numerical/backend/original-test change or source-data packaging.

Phase-start SHA256 audit preserves prior independent work. Intentional binary removals from public paths match originals in ignored holding. Earlier5A-D reports, previous core/simulation/advisory fixtures, backend application/feasibility/numerical source and existing backend tests remain unchanged. Git index/commits untouched. Asset history clearance is not inferred from a clean credential scan.

## Exact regression commands/results

| Command | Final result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` |212tests,zero skips,OK,24.304s. |
| `npm.cmd test --prefix frontend` |11files,111tests,zero skips,5.79s. |
| `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` in frontend with offline flags/origin |4files,15tests,zero skips,5.63s; actual Uvicorn TCP, not in-process TestClient. |
| `node scripts/browser_acceptance.mjs --offline` |8isolated Chrome cases,PASS; no automatic retries/skips. |
| `npm.cmd run lint --prefix frontend` |Passed, no final diagnostics. |
| Production build with explicit API origin above |Passed, clean compile9.6s,TypeScript10.7s,7static pages1270ms. |
| `npm.cmd run typecheck --prefix frontend` after clean build |Passed. |
| `.venv/Scripts/python.exe -m pip check` |No broken requirements. |
| `npm.cmd audit --prefix frontend --json` |0advisories; no auto-fix/upgrade. |
| `git diff --check`; `git diff --cached --check` |Passed. |

Development iterations exposed real defects listed above. New harness corrections included matching actual error headings, waiting for visible routes, filtering retained hidden Activity DOM in text assertions, and removing an incorrect SSR-only expectation for Radix's post-hydration value attribute (real browser value is verified). These corrections preserve the intended user-visible acceptance criteria; they do not remove failure paths. Before media remediation the optional missing WebM produced404; final artifact requests none. Existing Starlette TestClient/HTTPX deprecation in backend tests, Vite future config-loader and unrelated parent bun.lock Next warning remain; no suppression/unrelated upgrade.

## Remaining acceptance and Phase6 prerequisites

Essential supported local browser acceptance is now verified, replacing earlier browser-unavailable status. Physical devices, alternate browsers, screen readers/contrast/formal accessibility,2-3 actual fans/under2minute usability, hosted cold starts/SLA/public URL and fresh genuine live browser flow remain explicitly unverified. Public-facing release needs all RB01-07 decisions/verification in [release blockers](release-blockers.md), including unchanged historical P0s, permitted independent replay, safe publication/history policy and public resource limits. The CSS/SVG artifact exclusion does not clear old media history or football data rights.

**NO-GO for Phase6 production deployment.** Stop after this acceptance report; no automatic deployment, phase advancement, commit or push.

## Complete Phase5E modified-file inventory

Relative to the phase-start manifest, including overlapping pre-existing uncommitted files. Public binary deletions mean byte-identical originals preserved in ignored local holding, not destroyed:

- `.env.example`
- `PROGRESS.md`
- `README.md`
- `docs/backend/api-reference.md`
- `docs/feasibility/data-rights.md`
- `docs/integration/acceptance-matrix.md`
- `docs/integration/integration-matrix.md`
- `docs/integration/manual-browser-checklist.md`
- `docs/integration/media-remediation.md`
- `docs/integration/phase5-implementation-plan.md`
- `docs/integration/phase5e-report.md`
- `docs/integration/release-blockers.md`
- `frontend/README.md`
- `frontend/components/ai/grounded-advisory-card.tsx`
- `frontend/components/layout/app-shell.tsx`
- `frontend/components/layout/football-backdrop.tsx`
- `frontend/components/matches/hero.tsx`
- `frontend/components/matches/match-overview.tsx`
- `frontend/components/tactics/football-pitch.tsx`
- `frontend/components/tactics/sandbox-view.tsx`
- `frontend/components/ui/primitives.tsx`
- `frontend/lib/api/core.ts`
- `frontend/public/images/hero-stadium.jpg` (removed from public; preserved ignored locally)
- `frontend/public/videos/README.md`
- `frontend/public/videos/hero.mp4` (removed from public; preserved ignored locally)
- `frontend/tests/acceptance-backend.integration.ts`
- `frontend/tests/acceptance-regressions.test.ts`
- `frontend/tests/core-api.test.ts`
- `frontend/vitest.core-integration.config.ts`
- `scripts/browser_acceptance.mjs`

Ignored local diagnostics/tooling/media holding are intentionally excluded from publication. No raw restricted dataset, key, cache or screenshot was added to tracked/candidate source.
