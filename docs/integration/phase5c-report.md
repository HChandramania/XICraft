# Phase 5C — Simulation and comparison integration

6 December 2026. **Implementation and automated local verification PASS; CONDITIONAL GO for Phase5D after explicit owner approval.** Browser verification is unavailable, not claimed passing. No Phase5D/5E, public deployment, commit or push.

## Summary and scope

Connected manual validated drafts to the existing FastAPI simulation POST and rendered actual baseline/alternative results in the established visual design. Added exact result binding, independent browser-session comparison identities, cancellation/duplicate protection, stale-plan labels, result recovery and raw evidence/reference retention for Phase5D. Enabled no-change runs. No numerical model, coefficients, distributions, backend application/schema/configuration or dependencies changed.

Existing contracts determine scope: baseline and alternative are fields in **one atomic result**, not independently requested services. There is no backend branch CRUD or GET-result endpoint; independent experiments are completed-result records in bounded browser session state. Only the fixed on-pitch eleven can be reassigned; ingestion preserves earlier real substitutions, but manual bench substitutions remain unsupported. Historical actual-result reveal has no existing contract, so remains explicitly unavailable rather than implemented with invented data. These established constraints take precedence over conditional “where supported” language in the Phase5C brief; no material architectural change was needed.

Required context reviewed: repository instructions/product/technical/progress/setup documents; Phase5A/5B audit/matrix/plan; Phase1/model/backend API references and actual `schemas.py`, `api.py`, service/kernel/result registry; current frontend editing/transport/results/storage/tests; AI API/frontend handoff. Pre-existing working changes and all prior phase artifacts were preserved. A SHA256 start manifest under ignored `tmp/phase5c/` supports preservation checks.

## Integrated transport and lifecycle

1. User explicitly selects Run simulation after the current draft validates. Original/no-change runs are permitted. Formation, role-eligible slot swaps, numeric team controls and role actions remain manual. The current UI uses seed20261205 and2000runs; no new parameter controls or baseline override.
2. Existing centralized transport submits POST `/api/v1/simulations`: provider sessions use actual backend snapshot ID, controlled-team ID and alternative; demos use the authored snapshot body plus team/alternative. Both add seed/runs. Frontend route/session IDs, idempotency keys, opposition/configuration overrides and client coefficients are never added to real requests.
3. Backend independently validates and computes both branches together from its original checkpoint. No separate baseline fetch/cache reuse, comparison endpoint or client numerical model. Failed/incomplete comparisons render no partial substitute and preserve the draft/earlier results.
4. Structural/semantic decoding checks required branches, probabilities/normalization, units/ranges, finite parameters, timeline order/score consistency, native sensitivity and metadata. Binding verifies actual snapshot/team/source/clock/score/team order, original/alternative/opposition plans/profile and seed/runs. Missing/mismatched values become explicit errors, not zeros. Raw JSON is retained without an engine reimplementation.
5. A synchronous workspace lock plus per-session API lock reject duplicate/conflicting submits. Controls are disabled for the conflicting run; unrelated navigation remains available. Unmount cancels the client request; late responses are ignored even if fetch ignores abort. Cancellation does not promise interruption of already executing server CPU work. Timeout/failure releases locks; retry is deliberate and no mock fallback occurs.
6. The response header `X-XICraft-Simulation-Id` is captured alongside JSON. Missing exposed header leaves valid numeric results usable with an explanation-reference warning; malformed header is rejected. No AI request is made.
7. A local UUID identifies each completed comparison; repeated identical inputs can have distinct local IDs but the same content-derived server reference. Full result JSON, captured snapshot/team/submitted draft, source/config identity and actual header are retained. Switching existing comparison links does not apply tactics or rerun anything.
8. Up to8 completed results per API origin are held in browser session storage, with in-memory fallback when storage writes fail (including quota failure leaving older storage intact). Oldest records are evicted. No database or durable/shared history. Refresh/session loss can make results unavailable; invalid/legacy records never become real results. There is no GET-result network request or automatic recomputation.
9. Exact stale identity includes the full captured checkpoint, selected session/team, submitted plan, seed and runs. Editing, reset, another team/snapshot or changed checkpoint content cannot relabel old numbers as current. Refine/reset returns to the same frozen session; server expiry/restart may prevent a later rerun but does not rewrite the locally displayed old result.

### Verified contract distinctions

- Public result model is `xicraft-experimental-v1`; `sensitivity.model_version` is the **kernel** namespace `synthetic-shot-0d.1`. The decoder checks the latter against metadata.kernel_version, not the public model. An initial decoder mismatch was found by actual exported fixtures and corrected without changing backend fields/tests.
- Stored registry `content_hash` uses Unicode text directly (`ensure_ascii=False`); simulation `snapshot_hash` escapes Unicode JSON. They can differ for the same checkpoint. Both and the separately defined numerical projection hash are retained/labeled; direct equality would wrongly reject names with non-ASCII characters. Binding uses actual immutable IDs/context/plans rather than conflating these distinct digests.
- Python's seed contract permits full uint64. JavaScript helpers accept only nonnegative safe integers, avoiding silent rounding; runs remain integer1–10000. Current UI defaults are safely within that subset. Backend contract is unchanged.
- Baseline uses original plan; `opposition_policy.fixed_plan` and attributes remain unchanged across experiments. Both teams' resulting metrics may change through engine interactions. No adaptive manager or player ratings were added.

## Result presentation and units

The existing cards/chart/table/accordion/pitch navigation and animation remain. Necessary changes bind real data, add native evidence detail and replace mock-only ledger/sensitivity semantics.

| Output | Source and presentation |
|---|---|
| W/D/L | Branch probabilities0–1; display percentages from controlled-team perspective. Chart/table conversions only. Backend primary cards show one decimal. |
| Differences | `probability_delta_pp` is already percentage points; never multiply again or label as relative percent change. Small nonzero deltas retain visible precision rather than rounding to signed zero. |
| Goals/shots/quality | Team-ID-selected `parameters`: expected remaining goals/shots, quality (model goals-per-shot probability), expected final goals including checkpoint goals. No unavailable value becomes zero. Opposition cards correctly treat decreases as favorable display direction. |
| Scorelines | Highest-frequency sampled lists for display, values read from full backend distributions for both branches. Score tuples/keys follow returned `team_order`, independent of controlled side. An absent sampled score is labeled “Not sampled,” not impossible. |
| Ledger | Actual rule IDs, team, variable, baseline/alternative terms, signed contribution, trigger, explanation and hypothesis/status. Log-rate/logit-quality/native units remain distinct; no invented percent magnitudes or summing incompatible units. |
| Sensitivity | Native per-outcome server classification/range/zero-crossing/stability, analytical nominal deltas and27 cases. No mock robustness taxonomy. Monte Carlo probability and paired-delta standard errors are separately labeled sampling quantities; null is unavailable, never a confidence claim. |
| Timeline | Alternative representative run0; each backend shot appears once, goal boolean determines icon, backend running/final scores retained. Fractional times stored unchanged and displayed to0.1minute. No scorers, assists, real future events or selected entertaining run. |
| Evidence | Full raw wire result and model/kernel/seed/runs/RNG/Python/config/coefficient/implementation/adapter hashes, source/simulation hashes, provenance, missing evidence, assumptions/limitations retained. Expandable reproducibility panel; no hosted/calibration/causal guarantee. |

The S02 width case deliberately still has sampled win delta0pp and analytical win delta approximately−0.043697pp (display−0.044pp). Its adverse effect is neither suppressed nor relabeled an improvement. Hypothetical/non-calibrated labels and distinction between original checkpoint, baseline simulation and altered simulation remain explicit.

## Historical replay and AI boundaries

The installed ignored local replay was exercised with live acquisition and AI disabled: inventory AVAILABLE,count1; both sides completed no-change and altered simulations through stored references with fixed baseline/opposition. Nothing was copied, transformed, redistributed or packaged from that real source. A clean checkout without permitted local data still shows historical-unavailable with separate authored demos. Live success remains covered by earlier backend mocks/evidence, not new external acquisition in this phase.

Actual historical reveal remains explicitly unavailable in result UI: no backend contract or approved suffix packaging exists. The original checkpoint/AI data never contains actual continuation. FR-14 reveal and FR-02 observed-prefix event API still require owner scope/contract decisions; no silent P0 downgrade. Public-data/independent upstream/external-processing permissions and partial live coverage remain separate release gates.

AI panels remain Phase5D pending. No Groq request, frontend generated explanation, tactical recommendation/action application, automatic simulation or changed evidence contract. Original mocked backend AI regressions still execute as tests. Legacy mock components remain available only under explicit `/api/mock` configuration; core/result adapters import no mock engine or fixture at runtime. No failed production request substitutes mock outcomes.

## Complete Phase5C file inventory

Modified files that existed at phase start (including prior untracked files):

```text
PROGRESS.md
README.md
docs/backend/api-reference.md
docs/frontend/ai-integration-handoff.md
docs/integration/integration-matrix.md
docs/integration/phase5-implementation-plan.md
frontend/README.md
frontend/components/results/outcome-comparison.tsx
frontend/components/results/result-panels.tsx
frontend/components/results/results-view.tsx
frontend/components/tactics/sandbox-panels.tsx
frontend/components/tactics/sandbox-view.tsx
frontend/lib/api/client.ts
frontend/lib/api/contracts.ts
frontend/lib/api/core.ts
frontend/lib/api/index.ts
frontend/lib/session-store.ts
frontend/lib/utils.ts
frontend/types/api.ts
frontend/tests/core-api.test.ts
frontend/tests/core-rendering.test.ts
frontend/vitest.core-integration.config.ts
```

Created:

```text
docs/integration/phase5c-report.md
frontend/components/results/engine-details.tsx
frontend/lib/api/simulation.ts
frontend/lib/simulation-store.ts
frontend/types/simulation.ts
frontend/tests/fixtures/simulation-contracts.json
frontend/tests/simulation.test.ts
frontend/tests/simulation-rendering.test.ts
frontend/tests/simulation-backend.integration.ts
scripts/export_simulation_contracts.py
```

No backend application, kernel, original backend tests, dependencies/lockfiles, secrets or prior numerical evidence artifact changed. The new fixture contains only independently authored fictional actual offline API outputs, produced by existing Python models/engine/TestClient with provider/AI disabled. The exporter performs no external request and has `--check`. Previous Phase5A/5B reports/fixtures and24 original frontend tests were preserved. Two obsolete Phase5B assertions were updated transparently: core result loading now shows loading instead of “Phase5C pending,” and missing result retrieval now reports local result-not-found instead of pending. Both retain their original no-legacy-fallback/no-network intent and were not removed or skipped.

## Executed verification

Environment: Python3.13.15, Node24.18.0/npm11.6.2, Windows PowerShell. No install or new dependency. Backend commands from root; npm commands from `frontend/`.

| Command | Actual final result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` | **212 tests, zero skips, OK,21.400s**. Same baseline212, existing parity/leakage/provider/AI regressions retained. |
| `.venv/Scripts/python.exe -m pip check` | No broken requirements. |
| `.venv/Scripts/python.exe -B scripts/export_frontend_contracts.py --check` | Existing Phase5B fictional fixtures match current backend models; zero external requests. |
| `.venv/Scripts/python.exe -B scripts/export_simulation_contracts.py`, then `... --check` | Four fictional actual simulation API cases exported; check passed against current offline API. No source acquisition/external AI. |
| `npm.cmd test` | **8 files,88 tests passed,zero skips,5.03s**. Baseline62 preserved in intent plus26 new request/result/storage/component tests. |
| `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` | **2 files,7 tests passed,zero skips,3.78s**. Prior3 core tests plus4 simulation tests. |
| `npm.cmd run lint` | Passed, no final diagnostics. |
| `npm.cmd run build` | Passed; compile2.5s, TypeScript6.6s,7static pages980ms. |
| `npm.cmd run typecheck` after build | Passed. |
| `git diff --check`, `git diff --cached --check` | Passed; index/commit untouched. |

New coverage includes exact request construction/no extra fields, both-team mapping, no-change equality, adverse sampled-versus-analytical effect, original/opposition immutability, header readiness/missing header, malformed/partial branches and scores, parameter limits, duplicate prevention, ignored late cancellation, busy/invalid/network failure recovery, repeated independent IDs, local recovery without GET, legacy/tampered exclusion, capacity/quota fallback, team/checkpoint/config/plan stale detection, reset, result UI units/metadata/timeline/loading/AI pending. The existing212 backend tests already cover full numerical rules, random streams, sensitivities, provider replay leakage and AI isolation.

The opt-in actual HTTP suite uses authored S02/S04 with either side, full original/altered pairs, manual supported formation/assignment/action edits, repeated same-input equality/header consistency, and installed local historical original/altered pairs. It uses the unchanged backend, never mock numerical results. It performs no diagnosis/explain request. Disabled live acquisition is explicitly checked. No real live-provider smoke or paid access.

Development failures were resolved at their causes: sensitivity version namespace mismatch (new decoder corrected), two new render-test expectations that assumed fixture values/rules not actually present (changed to assert actual returned values/units), and an unused-import lint warning. No backend validation, fixture numbers or existing numerical expectations were weakened. A final storage edge-case review identified quota failure leaving old storage intact; a dedicated test now verifies new results remain in memory. No unresolved automated failure remains.

### Local launch and HTTP/browser evidence

Backend started with `PITCHAPI_ENABLED=false`, `AI_ENABLED=false`, `XICRAFT_CORS_ORIGINS=http://127.0.0.1:3105,http://localhost:3105`:

```powershell
.venv/Scripts/python.exe -B -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8105 --workers 1
```

Frontend build/test configuration `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8105/api/v1`; optional suite additionally `XICRAFT_CORE_SMOKE_AUTHORIZED=offline`. Production frontend launched using `npm.cmd run start -- --hostname 127.0.0.1 --port 3105`, ready613ms. Root, encoded demo match/sandbox and results-route HTML returned200; simulation CORS preflight200 for actual origin. Test servers stopped after verification.

Browser attempt: `cua.getState()` returned no apps/browsers; creating `iab` returned **“Browser is not available: iab.”** No client-hydration/click journey, screenshot fidelity, mobile layout, keyboard/touch/focus or browser history pass is claimed. Eight new static component-rendering tests and actual HTTP tests are separate automated evidence, not substitutes for browser acceptance. Full Phase5E acceptance remains deferred.

Existing warnings remain Starlette TestClient/HTTPX deprecation, Vite future native-config-loader warning and Next ignoring unrelated parent bun.lock. No unrelated upgrade or warning suppression. Local timing is not hosted performance/calibration evidence.

## Phase5D prerequisites and gate

Use `result.core.simulation_id` for trusted `/ai/explain`, not the local UUID or frontend session key. Full `core.wire` remains the numerical display authority; the AI backend resolves its own retained serialized evidence. Diagnosis uses actual provider snapshot ID or `demo:S02`/`demo:S04`, plus selected controlled-team ID. Keep raw observed/assumed/synthetic/simulated categories, source/snapshot/result identity, all mandatory uncertainty sections and stale-analysis guards. Missing/expired/evicted/restarted references must not cause client evidence reconstruction or automatic simulation. See the [updated AI handoff](../frontend/ai-integration-handoff.md).

Release blockers unchanged: browser/mobile/keyboard validation, genuine authorized unpaid Groq schema/access/latency/quality demonstration, upstream/external-processing/public-data permission, permitted independent replay packaging, partial live inventory, missing reveal/observed-event contract decisions and public hosting/resource protections. This phase establishes simulation/evidence readiness, not release P0 clearance.

**Gate: CONDITIONAL GO for Phase5D after explicit owner approval.** Actual simulation, both branches, correct numerical mapping, immutable originals/opposition, isolated repeat/reset workflows, stale labels, reference retention and automated checks pass locally. Browser behavior remains unverified. Stop here; no Phase5D integration, commit, push or deployment.
