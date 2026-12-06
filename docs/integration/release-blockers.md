# Phase5F release gate - 6 December 2026

**CONDITIONAL GO for the owner-authorized live-plus-labelled-synthetic release**, using only sanitized source and the single-instance topology in [Phase5F report](phase5f-report.md). No commit, push or deployment authorized/performed. The older Phase5E assessment below is retained historical evidence and is superseded for this submission by the explicit Phase5F owner scope.

| Prior blocker | Phase5F disposition |
|---|---|
| RB01 historical reveal / actual comparison | Explicitly deferred; no release claim or new implementation. |
| RB02 extra observed-event contract | Explicitly deferred for this release. |
| RB03 distributable real replay | Explicitly deferred; backend public routes disabled, frontend historical navigation omitted, no real bundles packaged. |
| RB04 unverified media/history | Production source package excludes all binary media/Git history; preserved originals remain ignored. Existing history must not be published or transferred. Use sanitized source only. |
| RB05 live readiness/public permission | Public use now confirmed by owner for this non-commercial demo, not independently legally verified. Genuine live HTTP/browser acceptance passed in the final targeted gate; see final-live-acceptance.md. Live remains subject to provider quota and supported fresh fixtures. |
| RB06 public resource protections | Global/per-client rate guard, body deadline, strict production CORS implemented; existing provider/AI budgets, payload/run/concurrency/cache bounds reused. Conditional on exactly one instance/worker and no restart/autoscaling loops. |
| RB07 hosted acceptance | Still required after separate deployment authorization: actual HTTPS domains/CORS, host/runtime setup, public URL and desktop/mobile/fallback/429 smoke. |
| Substitutions | Owner explicitly deferred during Phase5F clarification; formation/role/team controls retained; numerical logic unchanged. |

Prerequisites: host accepts sanitized archive/source without repository history; Python3.13.15/Node24.18.0 and persistent single backend process; actual frontend/backend HTTPS origins; server-only verified-free-tier Groq key and account spend controls; public smoke after authorization. Existing two genuine synthetic Groq validations reused; deterministic fallback remains available after bounded allowance expires. No additional feature work blocks this scoped local gate.

# Archived Phase5E blockers

6 December 2026. **NO-GO for Phase6 production deployment.** Local synthetic and installed-local-replay journeys are verified; this does not remove the original P0 requirements. No Phase6 work, deployment, commit, push or history rewrite is authorized. See [acceptance matrix](acceptance-matrix.md), [report](phase5e-report.md) and [media remediation](media-remediation.md).

## Remaining P0 decisions and prerequisites

| ID | Requirement / confirmed gap | Evidence and impact | Smallest required resolution / owner decision |
|---|---|---|---|
| RB01 | FR-14 actual historical reveal | No reveal API/handler or continuation in validated bundle. UI correctly says unavailable. An actual result cannot be recovered from simulated output or fabricated. | Approve a bounded separate reveal/retention contract and its legitimate suffix source, then implement/test prefix separation; alternatively explicitly revise the P0 product scope. Phase5E did neither. |
| RB02 | FR-02 observed checkpoint event timeline | Public MatchState/context has aggregate evidence, not a normalized event-list contract. Sampled run0 is simulated, never observed evidence. | Approve the minimal supported prefix-only event contract/display or explicitly revise P0 scope. Do not expose raw provider JSON or label simulation as observation. |
| RB03 | FR-01/FR-26 distributable independent real replay; NFR-07 | Installed ignored PitchAPI halftime bundle works locally. A second actual Uvicorn process with empty replay directory returned HISTORICAL_BUNDLE_UNAVAILABLE. Bundle schema/usage is explicitly local-only; no date/actual-continuation/public packaging approval. Clean checkout has only separately labelled fictional demos. | Owner review of minimized checkpoint provenance/rights, residual upstream uncertainty and distribution policy, then explicit packaging authorization and clean-checkout/offline tests. Existing broad provider permission is not a silent project-policy override. Synthetic demo remains the safe reliable demonstration alternative, not satisfaction of mandatory real replay. |
| RB04 | Public repository publication contains prior unverified media history | Owner confirmed old hero image/video rights unverified. Current production files/consumers/cache were remediated with original CSS/SVG and originals preserved ignored. Prior commits still contain binaries. | Keep existing Git history private and publish only a sanitized application artifact, or explicitly authorize a separate sanitized repository/history process. No history rewrite/push here. Current artifact media exclusion is resolved; repository redistribution remains conditional on this decision. |
| RB05 | Current live acceptance/partial coverage | Phase2 genuine evidence remains valid historical evidence; Phase5E verifies disabled/controlled failure modes, not a fresh real-live browser fixture. Current-date/five-candidate discovery remains explicitly partial. This is not proof that no live matches exist or a reason to reopen provider selection. | Before claiming fresh live readiness, execute only the necessary bounded existing-provider smoke under existing permissions and the persistent budget, or explicitly accept documented coverage limits/scope. Additional budget/scope requires approval. Do not add providers/polling or exhaust quotas. No unnecessary live calls were made in5E. |
| RB06 | NFR-05 public work/cost controls | Body/run/concurrency/process budgets are enforced and tested, but reset on restart and are not per-client/account-wide across workers. CORS is not authentication or abuse prevention. | Owner-approved public gateway/hosting/resource policy that bounds anonymous simulation work and third-party spend; review exact-origin HTTPS/CORS and worker/process behaviour. No speculative auth/infrastructure added. |
| RB07 | NFR-01/NFR-02 public/hosted acceptance | Local production runtime is verified; no public URL, hosted cold-start/load observation or hosted target verification exists. | After RB01-06 decisions and explicit Phase6 authorization, deploy within approved scope and smoke a clean desktop/mobile/public URL plus fallback and resource limits. Local timings are not hosted SLA proof. |

PitchAPI terms were rechecked at the existing official version; the current rights matrix remains authoritative. No source-data acquisition, redistribution or external processing permission was expanded. Provider-backed advice remains deterministic-only. Existing upstream uncertainty is a separate owner policy decision, not an assertion that all provider reuse is prohibited.

## Targeted defects resolved in Phase5E

| Severity | Defect | Root cause and minimal resolution | Regression evidence |
|---|---|---|---|
| P0 | Match/sandbox navigation rejected valid links | Next passed encoded JSON route segments; decode the outer array once while retaining literal percent sequences within IDs. | Added encoded/literal/double-encoding tests; actual View match/Take control routes in B1-B8. |
| P0 | Refine/rerun/reset could restore stuck/stale workspace | Next Activity retains page state; success left busy flags set, and reset needed a fresh draft read. Release request locks/status in finally; key fresh workspace navigation with documented bfcacheId. | Actual repeat, reset, reload, pending navigation and other-team tests. |
| P1 | Sliders had no interactive accessible name/value text | Labels were attached only to Radix root, not thumb. Forward both to interactive thumb. | Focused renderer regression and real keyboard sliders. |
| P1 | Full-screen pitch did not receive/contain/restore focus | Hand-built portal declared modal semantics without modal focus behaviour. Reuse existing Radix Dialog, close transient state when Activity hides, restore trigger. | Keyboard focus containment, nested-editor Escape, pitch Escape and restoration. |
| P1 | Expanded advisory metadata clipped long IDs | Unbroken simulation/evidence hashes exceeded narrow panel width. Wrap metadata text. | Browser paragraph/document overflow checks and screenshot review. |
| P0 publication hygiene | Unverified hero media was publicly served | Missing rights evidence, subsequently confirmed by owner. Relocate byte-identical originals to ignored holding, clean stale build cache, replace references with original CSS/SVG. | Static hero test, clean-build scan, old-path404, no media requests, desktop/mobile/tablet screenshots. |

## P1 / P2 follow-up

P1: wider genuine tactical relevance/fan clarity beyond two constrained synthetic Groq selections; a real2-3-person first-use study; physical-device and alternate-browser checks; screen-reader/contrast/full ARIA-pattern auditing. Core keyboard operation passes, but no formal accessibility compliance is claimed. Broader live coverage needs evidence, not an inferred global-empty claim.

P2: optional narrative/detail polish and internal duplicate demo/catalogue/status GET consolidation only if measurement shows benefit. Current duplicates are bounded local reads; no duplicate pending simulation/advisory or automatic provider call was observed. The former missing optional WebM404 disappeared with the owner-authorized media replacement; no video reintroduction is needed.

## Gate

Required tests/static checks and the supported local browser journey pass. The original historical P0s, publication policy and public protections remain unresolved, so the verdict is **NO-GO for Phase6 production deployment**. Owner decisions must be explicit; do not silently remove a requirement or treat this report as permission to publish. No further provider request or broad architectural change is needed to understand the remaining blockers.
