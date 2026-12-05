# Phase 4 — Advisory AI tactical assistant

> Provider revision (6 December 2026): the owner switched to Groq after this original report. Current transport/configuration uses `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-20b` (optional `openai/gpt-oss-120b`) and success source `groq`. See [Groq migration verification](groq-migration.md). The Gemini selection, smoke status and timings below are historical, not current provider claims.


Date: 5 December 2026. **Gate: offline implementation and regression verification PASS; real Gemini access/schema/latency/quality validation PENDING.** Stop for owner review. This is not public release approval or a claim that real AI has succeeded.

## 1. Executive summary

Implemented independent read-only tactical diagnosis and completed-simulation explanation, trusted categorized evidence, strict structured selection/grounding, bounded Gemini transport, deterministic fallbacks, caching, result retention and integration contracts. **209 tests pass, zero skips: all original 156 plus 53 new AI tests.** No frontend source or numerical equations/coefficients changed. No paid expenditure, external LLM request, provider acquisition, deployment, commit or index modification occurred.

Gemini selects/orders server-authored facts and conditional considerations rather than writing unrestricted prose. This is a deliberate grounding/expressiveness trade-off, disclosed for owner review. Real contextual selection quality is not established by mocked tests. P1 tactical review is deferred.

## 2. Files created and modified

Created `backend/app/ai/{__init__,config,client,schemas,evidence,prompts,grounding,service}.py`; `tests/production/test_ai.py`; `scripts/benchmark_ai.py`; `scripts/smoke_gemini.py`; [AI reference](ai-api-reference.md); [frontend handoff](../frontend/ai-integration-handoff.md); this report; [benchmark JSON](phase4-benchmarks.json); four `examples/ai-*.json` request/response artifacts.

Modified `backend/app/api.py`, `.env.example`, `AGENTS.md`, `IDEA.md`, `PRD.md`, `TRD.md`, `README.md`, `PROGRESS.md`, existing [backend API reference](api-reference.md) and [rights matrix](../feasibility/data-rights.md). No frontend application files, existing tests, dependency pins or numerical source changed.

## 3. Documentation scope changes

Recorded the explicit owner revision before implementation: manual-only formation, assignments, individual instructions and team controls. FR-07 diagnosis, FR-13 explanation and FR-16 fallback stay P0. FR-08 natural-language configuration moves from P0 to P2 with its superseded workflow recorded; deterministic compatibility remains P0 and read-only AI review P1. Removed the active TRD mutation pipeline/pending-patch workflow, preserving earlier phase evidence as dated history. AI services cannot modify tactics, snapshots, opposition, coefficients or results. Parallel Phase 3 frontend/Phase 4 backend authorization and the existing rights/public gates are explicit.

## 4. Selected provider and model

Candidate: **Google Gemini `gemini-3.5-flash-lite`**. Official model, pricing, structured-output, REST, limits and terms pages were checked on 5 December 2026; references and processing considerations are in the [AI reference](ai-api-reference.md). Older 2.5 Flash-Lite documentation restricts new-project access, so it was not assumed available. The selected lightweight model is documented with free-tier access and structured output; actual account entitlement/quota remains unverified. No provider fallback or multi-provider integration.

## 5. Dependency versions

No dependency added or upgraded. Reused Python 3.13.15, HTTPX 0.28.1, FastAPI 0.141.1, Pydantic 2.13.5 and existing exact transitive pins. Google Gen AI SDK: **not installed**; its additional dependency surface is unnecessary for one structured REST call. `pip check`: **No broken requirements found.** Existing Starlette TestClient HTTPX deprecation warning remains; no unrelated upgrade hides it.

## 6. AI architecture

Trusted snapshot/retained completed result → minimized authored evidence → task/versioned prompt → small provider protocol → strict selection schema → section/evidence/mandatory-qualification validation → server-rendered response. The AI service exposes no mutation, tool or numerical execution operation. Diagnosis's role-budget derivation reuses the existing pure allocation function; it does not run a simulation. Numerical simulation does not invoke or await AI.

## 7. Trusted evidence construction

Diagnosis resolves server snapshot IDs, or explicit authored `demo:S02`/`demo:S04`; verifies participating controlled side; labels score/minute, shots, available shot quality and starting shapes; adds derived role allocations and conditional trade-offs. Unknown statistics remain unavailable, never zero. Opposition profile/policy and role budgets are assumptions, not observed current tactics. Source names/player strings are not interpolated into prompts.

Explanation reuses `ExplanationPayload` and signed ledgers: tactical diffs, sampled W/D/L, nominal analytical win delta, both sides' expected shots/goals/quality, active rules and sensitivity. Individual instruction changes are summarized by action counts; assignment changes by affected slots, avoiding unnecessary player-level transmission. Source-field references and local provenance accompany evidence. No actual continuation or representative event list is sent to Gemini. Existing and new historical suffix-mutation tests preserve checkpoint evidence.

## 8. External-processing eligibility policy

External AI is eligible **only for exact server-authored fictional snapshots**. A synthetic client label is insufficient: simulation retention compares the resolved snapshot against the authored fixtures after domain validation. All provider-backed and arbitrary client-authored contexts receive local deterministic summaries. There is no override flag. PitchAPI provider-level permission and independent upstream/external-processing clearance remain distinct. No new permission, external transfer or public deployment is inferred from derived metrics/anonymization.

Free-service Google terms allow improvement/human review of submitted content and impose region/age conditions. Only nonsensitive independently authored evidence qualifies. Explicit `AI_FREE_TIER_CONFIRMED` additionally gates enablement; credentials alone cannot establish free entitlement. No paid account activation is authorized.

## 9. Tactical diagnosis

P0 implemented with score/remaining-duration context, either team, available checkpoint observations, starting/current-formation distinction, model-plan resources, compact-width/counter/directness interactions, conditional problems, manual avenues, risks, missing context and assumptions. It cannot diagnose player underperformance or actual pressing effectiveness from unavailable evidence. The output explains what to investigate manually, without promising improvement.

## 10. Simulation explanation

P0 implemented from trusted completed results. Explains manual formation/controls/assignment/instruction changes, both teams' expected attacking output and defensive exposure, signed rule mechanisms and engineering sensitivity. Analytical deltas remain distinct from sampled outcomes. Identical plans have no invented differences. Negative or neutral width effects retain their sign. Mandatory sensitivity text preserves zero crossing or insufficient-evidence classifications. No statistical significance, calibrated interval, fabricated event or causal guarantee is introduced.

## 11. Tactical review

P1 explicitly deferred to prioritize P0. No `/api/v1/ai/review` endpoint or reviewer UI is implemented. Existing deterministic `/api/v1/simulations/validate` remains responsible for legal tactics. Natural-language mutation remains P2 and has no `/ai/interpret` endpoint.

## 12. Structured contracts

Frozen, extra-field-forbidding Pydantic contracts: `AnalysisSelection`, `SelectionSection`, `EvidenceReference`, `AnalysisSection`, `TacticalDiagnosis`, `SimulationExplanation`, `AIServiceStatus`, `AIResponseMetadata`; `AIErrorResponse` aliases the existing error envelope. Provider output contains ordered evidence IDs only. Collections/text/output envelopes are bounded. Public metadata binds analysis, snapshot, controlled side, completed result, evidence hash, model/prompt, time, source, fallback, cache and timings. See [schema details](ai-api-reference.md).

## 13. Prompt design and versioning

`diagnosis-selection-v1` and `explanation-selection-v1` share advisory-only instructions: fixed opponent, manual ownership, engine authority, synthetic/observed/assumed distinctions, uncertainty, no fabricated statistics/events, tools or executable edits. Task-specific goals select relevant contextual evidence. Authored JSON evidence is separate from privileged instructions; source text is never treated as instructions. Required qualifiers cannot be dropped to improve the apparent tactical story.

## 14. Grounding validation

Reject unknown/duplicate IDs, missing/duplicate sections, cross-section attribution and omitted mandatory qualifications. No model-authored assertion is rendered, so invented numerical claims, team attributions, future goals and reversed directions cannot enter as prose. One optional corrective retry reiterates constraints without echoing rejected output; final failure falls back. These checks do not prove relevance, completeness of the authored catalogue, tactical expertise or a correctly specified numerical model.

## 15. Numerical correctness safeguards

Only trusted engine fields produce numbers. Existing exact-parity, no-change, both-team interaction and ledger/sensitivity regression tests still pass unchanged. Tests explicitly retain the failed positive-width hypothesis, positive/negative/neutral outcomes and a genuine S01 all-max case with positive nominal win delta but a zero-crossing tested range. Original simulation JSON is preserved; frontend numerical cards use it directly. No model scoring, coefficient tuning, adaptive opposition or automatic optimization was introduced.

## 16. Deterministic fallbacks

Authored evidence summaries handle disabled/missing credentials, unconfirmed free tier, external-processing restriction, busy capacity, exhausted request budget, timeout, rate limit, provider error, invalid/truncated/oversized output and schema/grounding failure. Metadata explicitly says `response_source:deterministic`, `fallback_used:true`, a sanitized reason and null model. No fabricated Gemini success. Failures do not cache, so later eligible recovery remains possible. Manual simulation remains available independently.

## 17. REST inventory and retention choice

GET `/api/v1/ai/status`; POST `/api/v1/ai/diagnose`; POST `/api/v1/ai/explain`. Existing simulation responses add an exposed `X-XICraft-Simulation-Id` header; their JSON contract remains unchanged. Chosen lifecycle: bounded serialized process-local result registry, not a database/recomputation. Defaults: 128 entries/two-hour TTL, 404 missing/evicted, 410 expired. Provider explanations also check snapshot retention. Cache: 64 successes/600 seconds; keys bind evidence, selected side, result, model and prompt. Use one worker; restart loses references.

## 18. Actual executed tactical diagnosis

The [executed request](examples/ai-diagnosis-request.json) selects `demo:S02`, Aster. The [response](examples/ai-diagnosis-response.json) is a **deterministic summary** because AI is disabled, not a generated model sample. It reports the fictional 0–1 halftime deficit, both teams' six supplied shots, unknown current formations, assumed compact opposition, and role-budget trade-offs. It warns that width takes resources from central/box access and distinguishes pressing-rule interpretation from observed performance.

## 19. Actual executed simulation explanation

[Executed response](examples/ai-explanation-response.json): S02 width 0.5 → 1, 2000 runs/default seed. Sampled W/D/L stay 0.064/0.207/0.729 in both branches; nominal analytical win delta is **−0.043697 pp**, not a positive-width benefit. Controlled expected shots **5.700000 → 5.679517**, goals **0.570000 → 0.567952**; opposition unchanged. C01 contribution **−0.003600** in log rate; tested win-delta range **[−0.054583, −0.032796] pp**, not a confidence interval. All values are backend-authored from the retained engine result. Example IDs are not durable across restarts.

## 20. Real Gemini smoke findings

Executed `.venv/Scripts/python.exe -B scripts/smoke_gemini.py --authorized-phase4`: **PENDING: enable AI with credentials and verified unpaid/free-tier access; no requests made.** Safe configuration inspection confirmed no Gemini key, AI disabled and free-tier confirmation false; no credential values were printed. External requests **0/6**, spend **0**. Real model version, latency, token use, JSON compatibility, selection relevance and fallback rates are unmeasured.

The optional script uses only independently authored synthetic diagnosis/incomplete-evidence/positive-result/negative-result cases, reserves attempts before transmission in an ignored ledger, locks concurrent runs and caps total persisted attempts at six. Corrective requests consume that same cap. Token usage is currently not retained by transport and would remain unavailable in that script; this telemetry limitation is explicit. Every future real output still needs manual review. No successful HTTP response would by itself prove tactical correctness.

## 21. Qualitative quality evaluation

Manually inspected the executed deterministic examples and their authoritative numbers; mocked success verifies only selection parsing/grounding, not LLM reasoning. No invented quality scores.

| Dimension | Observed finding | Real Gemini status |
|---|---|---|
| Grounding | Authored evidence/provenance; unknown IDs and unsupported assertions rejected | Pending |
| Numerical consistency | Adverse width result, sampled equality and signed ledger preserved | Pending |
| Tactical reasoning | Contextual resource/press/line hypotheses remain conditional; limited authored vocabulary | Pending |
| Uncertainty | Unknown current shape, assumed profiles and sensitivity limitations visible | Pending |
| Actionability | Manual comparisons suggested; no executable recommendation | Pending |
| Conciseness | Structured panels; deterministic fallback can be verbose when all optional evidence is selected | Pending |
| State safety | No mutation surface; API tests preserve inputs/results and forbid simulation from AI endpoints | Offline verified |

No claim of validated football expertise. Expressiveness, prioritization quality and briefing length deserve owner/provider review.

## 22. Actual commands and results

```powershell
.venv/Scripts/python.exe -B -m unittest discover -s tests/production -p test_ai.py -q
.venv/Scripts/python.exe -B scripts/run_tests.py
.venv/Scripts/python.exe -m pip check
.venv/Scripts/python.exe -B scripts/benchmark_ai.py
.venv/Scripts/python.exe -B scripts/smoke_gemini.py --authorized-phase4
git diff --check
git diff --cached --check
```

Focused suite: **53 tests, OK** (6.493 seconds). Full suite: **209 tests, OK, zero skips** (15.632 seconds). Pip check passed. Offline benchmark/example flow passed. Smoke accurately reported pending without requests. Working/cached whitespace checks passed. Initial new-test run found four test-harness errors (normalizer arguments/tuple mutation); corrected them without changing production normalization or old tests. A console-only Unicode inspection failure was rerun with UTF-8 stdout; files remained valid UTF-8. No unresolved test failure in the executed scope.

## 23. Performance measurements

Local CPython 3.13.15, independently authored S02; median of seven observations except numerical service (five). [Exact measurements/min/max](phase4-benchmarks.json):

| Stage | Median ms |
|---|---|
| Diagnosis evidence | 0.094 |
| Explanation evidence | 0.078 |
| Prompt | 0.061 |
| Parse | 0.010 |
| Grounding | 0.007 |
| Deterministic service summary | 0.284 |
| Mocked provider service end-to-end | 0.888 |
| Cached analysis | 0.124 |
| Result serialization/retention | 0.265 |
| Numerical service, 2000 runs | 85.618 |
| In-process HTTP diagnosis fallback | 3.811 |
| In-process HTTP explanation fallback | 3.625 |
| External Gemini latency | Unmeasured |

Small local samples, not a hosted SLA or proof of a speedup over older runs. Stages are independently measured and should not be added. Retention measurement excludes eligibility comparison/HTTP overhead. Numerical execution has no remote AI dependency. AI requests remain independently triggered. No distributed jobs, queue or polling infrastructure.

## 24. Request usage and resource policy

No external LLM or football-provider calls; no spend. Default six external attempts/process (including corrective failures), independent two-request nonblocking concurrency, 15-second shared attempt budget/cancellable transport deadline, 48000-byte outbound input, 16000-byte provider output and 2048 output tokens. In-flight duplicates fall back rather than queue. Runtime counters reset on restart and are not account-wide caps; smoke ledger persists across invocations. Never enable a paid project. Cross-worker/client deployment limits remain pending.

## 25. Security findings

Server-only keys; fixed Google HTTPS destination; no redirects, environment proxy, arbitrary user prompt, tools, code execution, file path or tactical mutation; body/output/token/concurrency/attempt bounds; sanitized errors; no raw prompt/response logging. Malicious source names never enter evidence text. Provider-shaped fixtures are ineligible even when fictional, so production provider paths cannot silently bypass the gate. Structured IDs cannot contain executable prose. Cache binds selected team/configuration/result and expires behind lifecycle checks. Remaining risks: selection relevance/omission within optional evidence, authored-template/model errors, account-tier misconfiguration, process-local limits and unvalidated public deployment conditions. Grounding does not establish calibration.

## 26. Frontend handoff

[Handoff](../frontend/ai-integration-handoff.md) documents briefing, deferred pre-run review and result explanation; loading/retry/stale state; result header retention; category/fallback labels; authoritative numerical rendering; missing/expired references; no automatic calls per edit/rerender. No frontend component, dependency, build or public UX claim is included. AI unavailability must never disable simulation.

## 27. Git status and preservation

Initial working tree was clean. Changes remain unstaged; no add/commit/push/branch switch/reset. The phase-start manifest is retained under ignored `tmp/phase4`; original tests, numerical sources and prior result artifacts remain byte-for-byte unchanged. Only existing `backend/app/api.py` and the explicitly updated rights document differ among the captured pre-existing backend/scripts/tests/feasibility files. The index fingerprint is unchanged. Full file inventory is described in section 2; no unrelated frontend work was overwritten.

## 28. Acceptance matrix

| Criterion | Verdict |
|---|---|
| Manual-only foundational scope; superseded mutation recorded | PASS |
| Original 156 tests preserved/passing; 53 new tests | PASS; 209 total, zero skips |
| Tactical Analyst / Simulation Analyst | PASS offline constrained implementation |
| Tactical Reviewer | DEFERRED P1 |
| Typed schemas, valid evidence IDs and numerical grounding | PASS offline tests |
| Correct uncertainty, no-change and failed width hypothesis | PASS offline tests |
| No tactical/snapshot/opponent/numerical mutation | PASS tested interfaces |
| Restricted-data transmission prevented | PASS code gate and mocked no-call tests |
| Simulation works without AI; labelled deterministic fallback | PASS |
| Documented API, executed examples and frontend handoff | PASS |
| Real provider testing | ACCURATELY PENDING; no credentials, zero requests |
| Actual Gemini tactical reasoning/schema/latency quality | UNTESTED; not claimed passing |
| Frontend untouched; no spend/public provider deployment | PASS within this phase |

Implementation completeness and real-provider validation are separate. Do not present this gate as final release P0 clearance.

## 29. Remaining limitations and blockers

Gemini credentials/free-tier entitlement absent; real schema/model access and contextual selection quality untested. Constrained evidence selection is less expressive than unconstrained diagnosis. Provider-backed data remains local-only for AI; upstream/public-data permissions remain unresolved. P1 reviewer, production rate limits/distributed state, mobile/keyboard integration, hosted latency and genuine grounded AI release success are not completed. Numerical predictive validity remains unestablished. Assignment start/deadline/remaining budget are still unknown.

## 30. Decisions requiring owner review

Review the evidence-selection trade-off before treating it as sufficient AI reasoning for the assignment. The brief authorized provider selection, small interfaces, result retention, resource limits and P1 deferral; routine implementation choices made without per-value approval were HTTPX instead of SDK, section-based public schemas, an additive result-reference header, exact-demo eligibility, TTL/cap defaults and six runtime attempts. No new scope expansion, model coefficient, paid service or rights waiver was adopted. Real smoke needs a configured, verified unpaid Gemini project; expansion to provider-backed external processing needs established applicable permissions. No decision is inferred from this report.

## 31. Recommended integration and Phase 5 scope

For owner review only: integrate the documented manual-only panels in independent Phase 3; configure unpaid Gemini and run at most six persisted synthetic smoke attempts, manually assessing relevance/uncertainty/conciseness; settle the release rights and Google client-region/age conditions; then plan end-to-end fallback/mobile/keyboard/public smoke and accurate ≤200-word submission. No Phase 5 or public deployment is started. **Stop after Phase 4 backend.**
