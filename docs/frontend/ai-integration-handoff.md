# Phase 4 frontend handoff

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
