# Phase 5 dependency-ordered implementation plan

## Phase 5E completed gate - 6 December 2026

Owner explicitly authorized acceptance and targeted defects only. Genuine production-browser testing was recovered using installed Chrome and isolated pinned playwright-core tooling under ignored tmp. Actual desktop/mobile/tablet/keyboard journeys, controlled failures, valid/invalid lineup swaps, reset/iteration, pending cancellation and numerical UI-to-HTTP checks pass after minimal fixes. Current counts:212 backend,111 frontend,15 actual HTTP tests,8 separate browser cases; lint/build/post-build tsc/dependency/hygiene checks pass. Owner-authorized original CSS/SVG replaces unverified public hero media; original files remain byte-identical in ignored holding.

[Phase5E report](phase5e-report.md), [full acceptance matrix](acceptance-matrix.md), [release blockers](release-blockers.md), [human browser procedure](manual-browser-checklist.md) and [separate media remediation](media-remediation.md) supersede earlier browser-unavailable assumptions. **NO-GO for Phase6 production deployment** while historical reveal/observed-event contracts, independent public real replay, publication policy, fresh live acceptance and public resource/hosting prerequisites remain unresolved. Phase6 is not authorized; do not automatically deploy or rewrite history.


## Phase 5D outcome - 6 December 2026

Phase 5D was explicitly authorized and is implemented. [Report](phase5d-report.md): actual manual diagnosis/explanation, categorized server evidence, source and identity checks, stale/cancel/duplicate protection, two accepted genuine Groq synthetic requests, controlled fallback coverage. Backend application, numerical model, dependencies and lockfiles unchanged. Current counts: 212 backend, 108 frontend, 11 actual FastAPI integration tests passing; lint/build/post-build types passing. Browser surfaces unavailable.

**CONDITIONAL GO for Phase 5E after explicit owner approval.** Phase 5E, deployment and release acceptance have not begun. Browser/mobile/keyboard, replay packaging/reveal, observed events, upstream/external-processing rights and public hosting/resource protections remain unresolved. Earlier proposed steps and gates below are dated history; Phase 5D no longer remains proposed.

6 December 2026. Phase5B and Phase5C were explicitly approved after the [audit](phase5a-audit.md); their implementation/status is recorded below and in the [Phase5B](phase5b-report.md)/[Phase5C](phase5c-report.md) reports. Phase5D–5E remain proposed and require separate approval. [Matrix](integration-matrix.md) specifies contracts/UX/acceptance and dated implementation status. No deployment or automatic progression is authorized. Existing numerical logic, visual design and backend contracts are preserved.

## Phase 5B handoff to Phase 5C

### Phase 5C implementation and handoff — 6 December 2026

Phase5C was explicitly authorized and implemented; detailed evidence is in the [report](phase5c-report.md). The original Phase5B handoff below is historical. Simulation is now enabled after validation, including no-change, through the existing atomic POST. Current unit/component count88 (prior62), actual core/simulation HTTP tests7 (prior3), backend212 unchanged. No backend numerical/contract/dependency change. Browser smoke remains unavailable, with no visual/mobile/keyboard pass claimed.

`frontend/lib/api/simulation.ts` constructs/decodes/binds requests/results and produces display-only projections. `types/simulation.ts` mirrors actual server results. `lib/simulation-store.ts` retains full evidence and independent comparison IDs, bound to exact checkpoint/team/plan/config and API origin, at most8 per browser session. When storage quota fails, new results remain available for the page lifetime. No branch CRUD, GET-result endpoint, database or persistent history was introduced. Original/opposition state does not accumulate changes between runs.

Phase5D must use `result.core.simulation_id` for `/ai/explain`, actual `result.core.session.core.snapshot_id` for provider diagnosis, and `demo:${source_id}` for authored demos, plus the selected controlled-team ID. Never send presentation `result.id` or frontend-route `result.snapshot_id` as backend IDs. Missing/expired/evicted references must produce an explicit explanation state without rerunning numerical simulation. Keep earlier results/analysis stale after edits. Raw local JSON is display state; server-retained evidence remains the AI trust boundary.

Retain analytical versus sampled deltas, native per-outcome sensitivity classifications and signed ledger units. `sensitivity.model_version` refers to the kernel; root version refers to the public model. Registry content hash and simulation snapshot hash use different Unicode serialization. These were verified implementation distinctions resolved in the frontend, not reasons to modify backend contracts or numbers.

**CONDITIONAL GO for Phase5D after explicit owner approval.** Simulation/evidence readiness is verified locally; browser validation, genuine authorized unpaid Groq schema/quality/latency, provider external-processing/public rights, independent permitted replay packaging, partial discovery and missing FR-14/FR-02 contract decisions remain. No AI request, public deployment or Phase5E acceptance implementation was begun.

Core discovery/detail/session/catalogue/manual validation now use actual backend routes by default. A configurable loopback development API base replaces implicit mocks; explicit `/api/mock` keeps the old isolated workflow. No backend application/schema/numerical files or dependencies changed.

`Snapshot.id` is a frontend session-route key containing source, resource, actual snapshot ID and selected team. **Do not send it as backend `snapshot_id`.** Use `snapshot.core.snapshot_id` for stored snapshots, `snapshot.core.state` for demos, `snapshot.core.controlled_team_id` for team identity, and `toPlan(draft)` for the exact `TacticalConfig`. `validationBody` already demonstrates the provider-reference versus demo-body split; Phase 5C can add seed/runs to its simulation request without changing the source snapshot. Diagnosis still needs `demo:S02`/`demo:S04`, distinct from internal `S02-synthetic`/`S04-late`; advisory integration remains Phase 5D.

Session URLs use encoded JSON identities, not invented backend endpoints. Next route params are already decoded once. Stored draft envelopes bind the complete checkpoint and selected-team session key; stale/obsolete data falls back to original controls. Snapshot evidence is recursively frozen, and editable values are separate maps. Historical recovery verifies the local resource's provider match association without live acquisition. There is no manual bench-substitution path.

Runtime decoders accept the current wire fields/versions, catch malformed/identity-inconsistent responses, and preserve original non-discrete numeric controls. Numeric simulation semantics remain absent from adapters. Phase 5C must retain raw result JSON/header and avoid the legacy result model's lossy ledger/sensitivity shape. Backend mode deliberately blocks simulation/results/advisory until their phases; retain these guards until the respective implementation is ready. A direct backend-mode results URL cannot revive old mock session data.

Core unit/component and actual FastAPI HTTP smoke are verified; browser/mobile/keyboard smoke remains unverified because no browser was available. Actual replay was tested only from the existing ignored local bundle with live acquisition disabled. Live success is fixture-tested, no new provider calls. Release gates for public rights/replay distribution, partial discovery, FR-14 reveal, FR-02 observed-event contract and genuine Groq quality remain unchanged. **CONDITIONAL GO for Phase 5C after explicit owner approval**, not a release verdict or permission to proceed.

## Decisions and dependency gates

1. Owner approves Phase 5B explicitly. Implement local existing contracts only. No need for a database, new state framework or backend alias routes.
2. Adopt the smallest frontend boundary: exact backend wire types/decoders plus presentation mapping where it preserves current layout. Retain raw authoritative R separately from display projections. This avoids forcing backend field names into every component while preventing mock numerical rules from influencing results. Do not preserve mock-only capabilities by inventing semantic mappings.
3. Represent source/resource ID, provider match ID, snapshot/reference ID and controlled-team ID separately. Proposed source-aware match URLs and team query/context are frontend choices to finalize in 5B; URLs are not new backend contracts. On missing team selection, request a manual choice, never silently choose a side. Drafts keyed snapshot+team+schema/model version; results retain context/header/raw response.
4. For synthetic context, reuse backend GET demo; validation uses Vd, simulation Sd, diagnosis uses explicit `demo:S02`/`demo:S04`. Provider contexts use registry S and Vs/Ss. Do not register synthetic snapshots through nonexistent POST routes.
5. Preserve C19/C20 as release blockers. PRD FR-14 actual reveal and FR-02 observed-prefix event visualization have no public contracts. Owner must separately authorize missing backend capability and permitted source packaging, or explicitly revise scope. Do not fold unapproved backend changes into a frontend mapping subphase.
6. Free-tier Groq confirmation/authenticated validation and provider external-processing/public rights remain separate permissions. Offline fallback integration does not require either. Do not enable services or spend during integration by implication.

## Phase 5B — Core API integration

**Scope:** M01–08 and M18 if useful: transport/base URL, source-aware match discovery/detail, side selection, immutable checkpoint/context, actual catalogue, manual compatible editing and deterministic validation. Include route/storage identity groundwork needed by later results/AI. No simulation-result or AI feature integration yet.

**Dependencies:** explicit approval; current backend offline regressions; frontend lockfile; backend running as one worker; frontend public base `/api/v1` and explicit actual-origin backend CORS. Real live testing needs separate bounded provider authorization; unavailable response is a valid local acceptance path. A licensed local replay bundle is required for an actual replay acceptance claim; synthetic demo is not a substitute.

**Likely files:** `frontend/types/api.ts`, `lib/api/{client,index}.ts`, `lib/session-store.ts`, `hooks/use-query.ts` where cancellation/identity requires it, `lib/tactics.ts`, `components/matches/{match-centre,match-card,match-overview,hero}.tsx`, `components/tactics/{sandbox-view,sandbox-panels,football-pitch,team-tactics-panel}.tsx`, match/sandbox route wrappers, `.env.example`, README, tests. A small wire-type/adapter module can be added under `lib/api/` if needed. `next.config.ts` only if a proxy is chosen explicitly; direct CORS is already supported and smaller. Backend files expected unchanged.

**Ordered tasks:**

1. Replace provisional network routes/types and success casting at the integration boundary; parse E and HTTP200 availability unions. Define valid wire contracts, source-aware context and defensive session decoding/versioning. Generate route types before standalone type checking (`next typegen` in installed CLI).
2. Use `/matches/live`, `/matches/historical`, `/demo/scenarios`; normalize their distinct inventories. Hydrate the two demos when needed; avoid live detail fanout from list rendering. Preserve partial/unknown/stale labels and local-only replay caveat.
3. Resolve detail by source/resource ID; support ineligible/no-checkpoint response, optional metrics, absent shirt number/date/short name, actual IDs and starting/current formation distinctions. Keep source versus cache timestamps separate; no current-formation fabrication.
4. Freeze through provider source route/body `{}` or resolve authored demo. Keep team selection client-side, reset keyed workspace, retain source and IDs through refresh/refine/navigation. No automatic provider refresh on every edit.
5. Bind five server formations/slots/roles/actions; include WB; display coordinate scale only. Map named display controls to actual numeric line/directness. Preserve any original numeric value exactly instead of snapping to discrete defaults.
6. Update formation/swaps to respect player eligible_positions. Unsupported layouts get explicit validation; do not broaden eligibility. One backend action/player, no mock-only multi-instruction semantics. Remove misleading out-of-position penalty copy where functionally necessary.
7. Serialize Vd/Vs and render structured errors/string warnings. Keep debounce, stale response protection and manual validation; compute change summaries only as factual plan diff. Exclude independent mock strengths/rules from real execution.
8. Update active setup docs and record exact commands/results in PROGRESS; stop at 5B review gate.

**Testing:** backend212 unchanged; frontend lint/typegen/typecheck/unit/build. Add meaningful contract fixtures from generated actual backend models/OpenAPI: all inventory variants, ineligible/no-checkpoint, absent stats/shirt numbers, WB/index/coordinate mapping, original-plan round trip, non-.5 original control values, team identity, valid/invalid formation/player/action, source-aware deep link and session invalidation. Test unavailable live plus actual local replay without provider calls where permitted. Component/browser checks for selection/pitch keyboard alternative at360px and desktop; record remaining gaps if replay bundle absent. No mock-only test counts as actual backend compatibility.

**Acceptance:** M01–08 satisfied; correct same immutable baseline for either team; no invented data; validation authoritative; no unexpected acquisition; error/loading/empty states functional; UI layout preserved except necessary control constraints; manual state survives handled failures; no known critical identity/contract defect.

**Risks/blockers:** source/team routing and old session hydration are coordinated changes; exact role eligibility may leave a selected formation invalid. Offer clear invalid-state handling, never silently change numerical rules. Live provider coverage and clean-checkout replay remain release blockers, not a reason to claim false completeness.

**Exclusions:** result simulation mapping, AI rendering/calls, engine/schema/coefficients, review/reveal/event APIs, dependencies beyond justified tooling repair, auth/database/polling/deployment/paid requests.

## Phase 5C — Simulation integration

**Scope:** M09–12: validated real request, both branches, header/result retention, output metrics/distributions/ledger/sensitivity/timeline, refine/reset and provenance. Preserve design using real field projections. Enable deliberate no-change simulation.

**Dependencies:** 5B approved gate; exact T/identity/session context; actual R fixture/response; backend header exposed by CORS. No Groq dependency.

**Likely files:** API client/index/wire adapter/types; session-store; `components/tactics/{sandbox-view,sandbox-panels}.tsx`; `components/results/{results-view,outcome-comparison,result-panels}.tsx`; results route; methodology dialog; tests; README and PROGRESS. Backend expected unchanged.

**Ordered tasks:**

1. Send Sd or Ss, seed/runs within limits, no idempotency_key. Keep local in-flight duplicate lock and deliberate retry. Allow valid original plan, including zero change; do not change backend defaults.
2. Return R plus header metadata from transport; retain raw result, completed-result reference, source/checkpoint/team/plan identity. Explicit missing-header state affects future explanation only, not numerical result visibility.
3. Replace GET-result fallback with session retrieval and honest missing-session flow. Snapshots expiring later do not erase already stored numeric evidence; refine/explain must respect authoritative server lifetime. Never auto-rerun simulation to rebuild trusted evidence.
4. Map branch parameters by team_id and scoreline/timeline tuples by team_order. W/D/L and deltas remain controlled-team perspective; expected remaining versus final/sample metrics remain distinct. Preserve backend precision until formatting.
5. Render actual signed ledger variables/units/conditions/status, actual27-case sensitivity classifications, analytical deltas, Monte Carlo errors, missing-data/assumption/metadata provenance. No invented category percentages or synthetic confidence interval.
6. Use alternative representative run0 shots with goal boolean/quality/running score; derive goal icon only as presentation. Preserve fractional minutes and final score; no independently sampled timeline. Show hypothetical label.
7. Refine/reset same frozen snapshot/team, preserve draft on failure and label old result stale when plan changes. Expose seed/runs/model/RNG/hash/limitations in methodology/details without overwhelming main layout. Stop for 5C review.

**Testing:** backend212; frontend checks/build and fixture contract tests with both controlled teams, missing quality, no-change exact equality, adverse S02 width effect (sampled0pp vs analytical about−0.043697pp), zero-crossing/insufficient-evidence sensitivity, signed bounds, no event-goal duplication, empty timeline, expired/missing context/result storage, duplicate-click and simulation failure draft preservation. Run actual offline FastAPI/browser synthetic journey and permitted local replay; compare UI values to received JSON, including away-team score orientation. Document performance of executed environment only.

**Acceptance:** M09–12 complete; every numeric output engine-authored; identical original plan equality retained; no mock numerical code in integrated request/result path; both sides correct; no GET result fabrication; same checkpoint/opposition throughout; meaningful errors and reproducible request metadata.

**Risks/blockers:** simplifying R to old mock types could discard uncertainty/qualifications or corrupt log/logit units. Prefer retaining actual fields over lossy mappings. Retention is per-process, not durable history; do not add persistence to conceal this limit.

**Exclusions:** numerical changes/tuning, baseline override, additional simulations for presentation, autonomous AI, real Groq invocation, actual reveal/observed-event endpoints unless separately authorized, public hosting.

## Phase 5D — Groq advisory integration

**Scope:** M13–15: real status, explicit diagnosis/explanation, complete categorized evidence rendering, identity/lifetime checks and graceful deterministic summaries. Finish active frontend Gemini-to-Groq migration. No tactical-review P1 work.

**Dependencies:** approved 5C gate/header retention; actual A contract and evidence/category metadata. Offline deterministic acceptance requires no credentials. Real Groq success requires explicit applicable authorization, server-only credentials, verified unpaid access and remaining persisted request budget; do not reset budget for this phase. Provider-backed evidence is still externally restricted.

**Likely files:** `types/api.ts`, API client/index/adapter, `components/ai/advisory-card.tsx`, sandbox/results parent views, session result metadata, frontend README/setup, tests and PROGRESS. Backend expected unchanged unless a genuine audited defect is separately authorized.

**Ordered tasks:**

1. Decode AIServiceStatus; show disabled/missing/free-tier-unconfirmed/configured accurately, never infer provider health. Manual editor/results remain usable on status failure.
2. Send diagnose snapshot reference plus actual controlled-team ID; explain uses captured simulation header only. No client-authored probabilities/prompts/evidence patches.
3. Render headline and every required section/item as plain text with observed/derived/assumed/synthetic/simulated/unknown labels, evidence/provenance and limitations. Badge Groq as AI-selected analysis, deterministic as Deterministic model summary with reason. Avoid implying unrestricted provider-written reasoning.
4. Reset/key by snapshot/team/result. Ignore stale/late responses; old result explanation visibly stale on edits. Requests occur only on user action, not edits/renders/polling; bounded intentional retry. Do not make new AI service calls to hide retention expiry.
5. Validate response metadata identity and type/evidence scope before display. Missing simulation ID or404/410 gives clear manual recovery while retaining numeric result.
6. Update active Gemini consumer/docs wording; retain historical Phase4/migration evidence accurately. Stop at 5D gate; actual provider smoke is optional until separately authorized but remains necessary for final release claim.

**Testing:** backend AI56 and full212 regression suite; frontend lint/typecheck/test/build. Actual disabled-service diagnosis/explanation through browser; mocked responses for Groq success/timeout/invalid/provider unavailable/rate-limit/budget exhaustion, HTTP200 fallback and all categories. Test late response across team/snapshot/result changes, invalid identity, explanation retention expiry and editing during AI loading. Assert no state/simulation mutation. If real smoke authorized, execute existing capped script with synthetic evidence only, inspect schema/grounding/qualitative relevance/latency and record actual outcome, never turn mocked success into real success.

**Acceptance:** M13–15; no active Gemini discriminator; complete evidence qualifications; correct fallback200 label; AI does not change controls or numbers/initiate simulation; manual flow works disabled/error; provider-backed contexts deterministic. Real Groq access/schema/quality status separately explicit.

**Risks/blockers:** six-attempt budget/account entitlement, strict schema acceptance and evidence-selection quality unverified. Configured status is insufficient; fresh signed result reference required for explanation. No paid request is authorized by this plan.

**Exclusions:** natural-language editor, apply buttons, autonomous decision making, unrestricted prose generation, P1 reviewer, sending provider data to Groq, spending/credential edits/public deployment.

## Phase 5E — End-to-end validation

**Scope:** integrated local P0 validation against real FastAPI contracts, failure/recovery, mobile/keyboard, numerical/provenance verification and release-readiness report. Public URL smoke/deployment needs separate explicit authorization. No automatically inferred release permission.

**Dependencies:** owner-approved completed5B/5C/5D; explicit decision on missing FR-14/FR-02 capabilities, permitted independently packaged real replay and partial live coverage; genuinely successful permitted Groq demonstration before declaring final release. If unresolved, report conditional/failed release gate instead of removing criteria.

**Likely files:** existing/new frontend integration/browser tests and fixture utilities; narrow backend contract regressions only if needed; test scripts/config if justified; README, PROGRESS, final integration verification/report and later ≤200-word submission note when release scope authorized. Application fixes require smallest reviewed changes within authorized phase. New browser tooling dependency must be justified/pinned/lockfile-preserved; existing24 tests lack browser coverage.

**Ordered tasks:**

1. Reproduce clean install/type generation/lint/types/unit/build and backend212/pip check. Start actual backend one worker and production frontend with correct base/CORS, no mock execution path. Record exact launch/env placeholders and versions.
2. Run desktop and360px complete journey for each demo and either team: select→freeze/context→manual change→validate→simulate→results→explain→refine/reset. Assert received engine numbers and IDs unchanged across UI, backend and AI evidence.
3. Run permitted actual replay with live disabled/missing credentials/outage and later provider events poisoned. Independently verify no live request, no suffix exposure, immutable prior snapshot and reproducibility. Synthetic success is separate evidence.
4. Test live available/unavailable/stale/rate-limit/incomplete/unsupported11v11 and deliberate manual refresh under authorized bounded mocked acquisition or separately approved real smoke. Never imply partial scan finds all live fixtures.
5. Test body/run/concurrency errors, malformed responses, network interruption, storage disabled, expired/evicted snapshot/result, restart, rapid route/team/draft changes and duplicate submission. No automatic simulation/provider/AI retry loops; preserve user draft/results.
6. Keyboard traversal/select/swap/instruction/dialogs, touch interactions/focus, screen-reader labels/table alternatives, reduced motion, loading/error/empty states, no main-panel horizontal overflow, appropriate stale labels. Measure warm local timings and cold behavior; hosted NFR02 remains unverified without hosted check.
7. Verify no browser credentials/raw restricted assets/future-result payloads; all source attribution/unknowns/model assumptions/seed/config metadata visible. Review read-only AI success and fallback qualitatively.
8. Publish verification report/gate, exact tests/skips/remaining blockers and updated PROGRESS. Stop for owner decision. Do not push/deploy/commit or automatically proceed to release.

**Acceptance:** approved P0 FR/NFR matrix actually evidenced; independent real replay, actual reveal if still required, accurate live limitation, successful grounded Groq plus deterministic fallback; preserved numerical/leakage regressions; browser/mobile/keyboard checks passed; public URL only if later authorized. Otherwise clearly name unmet criteria and return NO-GO/conditional gate, never “complete functional application” based on unit tests alone.

**Risks/blockers:** release rights, replay packaging, absent reveal/prefix-event contracts, partial live coverage, genuine provider AI performance, host cold starts/rate protection. Backend HTTPX deprecation and frontend peer/Vite/parent-lock warnings are existing nonfatal maintenance concerns; avoid unrelated upgrades while tests pass.

**Exclusions:** new product features, calibration claims, data scraping/provider substitution, extra sports, adaptive manager, auth/database, paid API calls, public deployment or commits without separate instruction.

## End-of-subphase evidence protocol

Each authorized subphase updates PROGRESS with UTC timestamp, exact changed files, model/data/prompt versions (unchanged unless explicitly approved), executed command outputs/counts/skips, deviations/risks and acceptance verdict. Run impacted checks, preserve existing tests and visual design, stop at failed gates or unresolved scope conflict. Phase 5B–5E approval remains with the owner; this plan grants none.
