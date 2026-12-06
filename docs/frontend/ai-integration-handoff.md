# Phase 4 frontend handoff

## Phase 5D consumer implementation - 6 December 2026

Actual consumers now use `lib/api/advisory.ts` and `components/ai/grounded-advisory-card.tsx`; legacy flat analysis types are used only by explicit standalone mock mode. All seven diagnosis/eight explanation sections, evidence text/categories/team/source fields/provenance, metadata and limitations are retained. UI displays **Groq - AI-selected analysis** versus **Deterministic model summary** based on validated metadata. GET status is configuration only, independent of manual POSTs.

Diagnosis targets `demo:${source_id}` or stored `snapshot_id`, plus selected team; it describes the frozen checkpoint, never the edited draft. Explanation uses only `result.core.simulation_id`; expected snapshot/team come from immutable `core.wire`. Local route IDs/UUIDs and raw client evidence are never sent. Requests abort on keyed session change/unmount; cancelled late responses are ignored. Draft edits leave diagnosis scoped to the checkpoint and block new explanations for stale completed comparisons. Missing/expired references never trigger reconstruction or simulation.

Two genuine Groq requests on authored fictional S02 were accepted on 6 December 2026 after owner verification of unpaid access. See [Phase 5D report](../integration/phase5d-report.md). This supersedes pending-consumer/provider statements in the historical Phase 4/5C sections below. Provider-backed data remains deterministic-only. Browser/mobile/keyboard and final release validation remain pending.

## Phase 5C consumer handoff — 6 December 2026

Actual simulation UI is connected; advisory requests remain deferred. A completed presentation result contains `core.wire` (full server simulation JSON), `core.simulation_id` (captured `X-XICraft-Simulation-Id` or null), `core.session` (frozen selected snapshot/team), `core.submitted_draft` and `core.plan_identity`. Only `core.simulation_id` belongs in `/ai/explain`; presentation `result.id` is a local UUID and `result.snapshot_id` is a frontend session-route key. Do not send either as an authoritative backend reference.

Diagnosis should resolve provider `result.core.session.core.snapshot_id` or `demo:${source_id}` (`S02`/`S04`) and the participating `controlled_team_id`. Internal authored snapshot IDs `S02-synthetic`/`S04-late` are distinct from diagnosis references. Store/identity checks remain scoped to API origin and exact checkpoint/team/submitted plan; earlier results are visibly stale after manual edits. No AI should run on comparison switching or draft changes.

The result store retains at most eight comparisons for the current browser session; the backend independently retains trusted results with bounded capacity/TTL. Missing header, backend restart or expiry must remain an explicit explanation error. Do not reconstruct trusted evidence from locally stored JSON or rerun simulation automatically. Local result JSON is display state, not an AI authority boundary.

Keep `core.wire.probability_delta_pp` sampled deltas separate from `core.wire.sensitivity.nominal_delta_pp` analytical deltas. Native per-outcome sensitivity classifications and Monte Carlo errors are already shown; the ledger uses actual signed log/logit/native units. `sensitivity.model_version` identifies the kernel, whereas root `model_version` identifies the public model. Registry `content_hash` and simulation `snapshot_hash` use different Unicode serialization and must not be treated as the same digest. All original read-only/provider-processing restrictions below remain unchanged. Phase5C makes no Groq request or quality claim.

Phase 3 frontend work remains independent; no frontend source was modified. The [AI API reference](../backend/ai-api-reference.md) contains complete schemas, executed examples, errors, limits and data policy.

## Three integration points

1. **Tactical briefing** in Match Overview or Tactical Sandbox: explicitly request `POST /api/v1/ai/diagnose` with `{snapshot_id, controlled_team_id}`. Fictional references are `demo:S02` / `demo:S04`; provider contexts use their stored snapshot IDs. Show situation, observations, conditional problems, considerations, risks, missing evidence and assumptions.
2. **Review My Tactics** before simulation: P1 deferred. No review endpoint exists; omit this action or clearly mark it unavailable. Existing `/api/v1/simulations/validate` remains authoritative for validity.
3. **Simulation explanation**: retain `X-XICraft-Simulation-Id` from the successful existing simulation response. CORS exposes this header. Explicitly request `/api/v1/ai/explain` with `{simulation_id}` when opening/requesting explanation. Show overall, changes, attacking, defensive, trade-offs, sensitivity, experiments and limitations.

Every tactical edit remains manual. AI panels are read-only; no natural-language editing input, Apply AI Changes button or action-confirmation workflow is required. AI never starts simulation. Users may ignore every consideration.

## Rendering and stale state

Render the headline and ordered `sections[{section, items}]`. Display `items[].text` as plain text with category labels and optional expandable evidence/provenance. Team aliases map to the frozen selected sides. Check `metadata.snapshot_id`, `controlled_team_id`, `simulation_id` before accepting a response. Evidence IDs are scoped to `evidence_hash`.

Use the original simulation JSON for numerical cards/charts/timelines. Groq selects/orders backend-authored evidence, rather than writing unrestricted prose or statistics. Preserve separate sampled versus analytical metrics, zero-crossing sensitivity and unknown current formation labels.

Label `metadata.response_source == "deterministic"` **Deterministic model summary**, with a friendly fallback reason. Label Groq success **AI-selected analysis**. HTTP 200 fallback is usable content, not a Groq success. Status `configured` is configuration readiness, not a provider-health guarantee; deterministic summaries remain available when AI is disabled.

## Loading and retry

AI loading never disables editing or simulation. Request once when needed per snapshot/team, and per completed result when explanation is requested. No calls on every formation change, swap, slider movement, instruction edit, rerender or refresh; no polling.

Preserve plans/results on failure. Ignore responses for previous identities; mark earlier explanations stale after tactical changes. Offer deliberate retry for transient failures without automatic loops. Backend default: 15-second shared budget, one corrective retry, six attempts per process. Missing credentials are expected by default.

Results/snapshots are bounded, process-local and expire after two hours by default. On 404/410 explain expiry/eviction/restart; rerun only through a user action. Never send old client probabilities to reconstruct trusted evidence.

## Remaining restrictions

Provider-backed data uses deterministic summaries until external-processing permissions are established. Only exact authored fictional checkpoints qualify for Groq. No paid spend/public provider-data deployment is approved. Real Groq validation remains pending without credentials. Frontend implementation, mobile/keyboard checks, public smoke and Phase 5 are outside this backend phase.


## Groq provider revision - 6 December 2026

Successful AI responses now identify `metadata.response_source: "groq"` (formerly `"gemini"`). Update any provider-specific discriminator or label. Endpoints, evidence structure, `deterministic` fallback, simulation result header and manual-only flow are unchanged.
