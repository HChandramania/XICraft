# Advisory AI API — Phase 4

## Phase 5D validation update - 6 December 2026

No backend contract or application logic changed. The frontend now consumes all three actual advisory endpoints with runtime structural and identity checks. Backend catalogue/section/mandatory-evidence validation remains authoritative; frontend does not duplicate an allowed-evidence catalogue.

`openai/gpt-oss-20b` strict JSON-schema support was verified against [Groq's model page](https://console.groq.com/docs/model/openai/gpt-oss-20b) and [structured-output documentation](https://console.groq.com/docs/structured-outputs). After owner confirmation of unpaid access, exactly two synthetic requests were accepted through real HTTP handlers, parsing and grounding with `response_source=groq`, `fallback_used=false`: diagnosis 1253.05ms/1624 tokens; explanation 1326.84ms/1560 tokens. See [Phase 5D report](../integration/phase5d-report.md) for methodology and limitations.

`scripts/smoke_advisory.py --authorized-phase5d` requires existing enabled/credential/free-tier gates, performs at most two attempts with retries disabled for this smoke only, and shares the existing six-attempt persisted migration ledger/exclusive lock. Production defaults and `.env` are unchanged. Smoke-only transport telemetry retains available numeric token counts; production response metadata still omits token usage. Do not rerun without a reason or send provider-backed data externally.

Provider migration: success metadata now uses `response_source: "groq"`; clients must replace the former `"gemini"` discriminator. Endpoint paths and deterministic fallback contracts are unchanged.

All AI operations are read-only and explicitly requested. Manual editing and numerical simulation work without AI. P1 tactical review is deferred. No interpretation, chat, mutation, tool-calling or automatic simulation endpoint exists.

## Routes and trusted inputs

| Method/path | Request | Response |
|---|---|---|
| GET `/api/v1/ai/status` | None | Configuration availability and restrictions; no network probe |
| POST `/api/v1/ai/diagnose` | `{"snapshot_id":"demo:S02","controlled_team_id":"Aster"}` | `TacticalDiagnosis` |
| POST `/api/v1/ai/explain` | `{"simulation_id":"simulation-<returned-hash>"}` | `SimulationExplanation` |

Requests forbid extra fields, including prompts, observations, probabilities and patches. IDs are nonempty strings up to 160 characters. Existing streamed body limits apply (64 KiB default). Full schemas: `/openapi.json` and `/docs`.

Diagnosis resolves an existing server snapshot or one of two explicit server-authored fictional references, `demo:S02` / `demo:S04`. Both participating sides are selectable (`Aster` / `Birch` in demos). Arbitrary client snapshot bodies cannot be submitted as verified evidence.

## Simulation result lifecycle

`POST /api/v1/simulations` preserves its JSON response and adds **`X-XICraft-Simulation-Id`**. CORS exposes this header to approved origins. Retain it and pass it to `/api/v1/ai/explain` when the user requests analysis. The backend retrieves a serialized server-owned completed result; it never trusts client probabilities and never reruns simulation for explanation.

```javascript
const response = await fetch('/api/v1/simulations', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(validatedSimulationRequest)
});
if (!response.ok) throw new Error('Simulation failed');
const simulation = await response.json();
const simulationId = response.headers.get('X-XICraft-Simulation-Id');
// Later, on an explicit explanation request:
const analysisResponse = await fetch('/api/v1/ai/explain', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ simulation_id: simulationId })
});
```

This JavaScript illustrates the contract; executed examples use `scripts/benchmark_ai.py`. Defaults: 128 retained results, 7200-second TTL, FIFO eviction, bounded expiry tombstones. Content-identical serialized results share an ID; repeating a simulation renews retention. Entries disappear on restart and are not shared across workers; use one worker. Provider explanations also require the originating snapshot to remain retained/unexpired. These checks precede analysis cache lookup.

## Response schemas

Both public response types contain `headline`, `sections` and `metadata`. Each section has a `section` name and `items` containing resolved `EvidenceReference` objects:

```json
{
  "evidence_id": "E001",
  "category": "synthetic",
  "team": "both",
  "text": "The controlled team is trailing, 0–1, at minute 45 (HT). The model uses 45 remaining regulation minutes.",
  "source_fields": ["score", "minute", "period", "remaining_minutes"],
  "provenance": []
}
```

Provenance is abbreviated above; actual examples retain source entries. Evidence IDs are scoped to `evidence_hash`, not globally meaningful. Categories: `synthetic`, `observed`, `derived`, `assumed`, `simulated`, `unknown`. Team aliases: `controlled`, `opposition`, `both`, `none`. `source_fields` use descriptive selected-team projections (`teams.controlled`, not literal array indices) and versioned rule/model paths. Original provenance is distinct from an item's derived/simulated status.

| Analysis | Section names and meaning |
|---|---|
| Diagnosis | `situation` summary; `observations` checkpoint facts; `problems` conditional interpretations; `considerations` manual avenues/resource interactions; `risks`; `missing`; `assumptions` |
| Explanation | `overall` nominal analytical and sampled comparison; `changes`; `attacking` own expected output; `defensive` opposition output; `trade_offs` signed rules; `sensitivity`; `experiments`; `limitations` |

Bounds: 7–10 sections, 1–5 items per section, item text 1–1000 characters, headline 1–120 characters. The provider-facing `AnalysisSelection` is smaller: section names plus ordered `evidence_ids` only. Groq selects/prioritizes authored statements; it does not compose unrestricted prose. Validation rejects unknown/duplicate IDs, wrong section attribution, missing mandatory qualifications, extra fields and unsupported output structures. Negative/no-change findings and sensitivity qualifications cannot be omitted. This deliberately limits expressive reasoning.

Metadata contains `analysis_type`, `response_source` (`groq` / `deterministic`), `model_identifier` (null for fallback), `prompt_version`, `snapshot_id`, `controlled_team_id`, `simulation_id` (null for diagnosis), `evidence_hash`, `generated_at_utc`, `fallback_used`, `fallback_reason`, `cached`, `limitations`, `timings_ms`. Versions: `diagnosis-selection-v1`, `explanation-selection-v1`. Hash binds task, identities, categorized evidence and allowed/required references. Cached responses preserve original generation time; timing keys report evidence/cache/total on hits, and evidence/prompt/provider/parse/grounding/total on uncached responses.

Render authoritative numeric cards from the original simulation JSON. Evidence text is server-formatted explanatory content, not generated statistics. Show “AI-selected analysis” for Groq and “Deterministic model summary” for fallback.

## Availability, errors and retries

Status availability: `disabled`, `missing_credentials`, `free_tier_unconfirmed`, `configured`. Configured means configuration readiness, not provider health, remaining quota or validated tactical quality. Status also returns `credentials_configured`, `supported_capabilities`, `fallback_available`, `restrictions`; never secrets.

Handled analysis failures return **HTTP 200 with deterministic content** and `fallback_used:true`. Reasons: `disabled`, `missing_credentials`, `free_tier_unconfirmed`, `external_processing_restricted`, `analysis_busy`, `request_budget_exhausted`, `timeout`, `rate_limited`, `provider_error`, `invalid_output`, `input_too_large`, `output_too_large`, `grounding_or_schema_failure`. Unknown provider exceptions are sanitized. At most one corrective retry follows schema/grounding failure, without echoing rejected output. Transport/rate-limit/service errors are not retried. Failed analyses are not cached.

Transport/reference errors reuse the application envelope:

```json
{"error":{"code":"SIMULATION_NOT_FOUND","message":"Simulation reference is missing or was evicted","details":[]}}
```

| HTTP | Cases |
|---|---|
| 404 | `SIMULATION_NOT_FOUND`, `SNAPSHOT_NOT_FOUND`, unknown fictional reference/route |
| 410 | `SIMULATION_EXPIRED`, `SNAPSHOT_EXPIRED` |
| 422 | `invalid_request`, `unknown_controlled_team` |
| 413 | `body_too_large` |
| 500 | Sanitized unexpected application failure |

Keep analysis loading independent of simulation. No polling, automatic fallback retries or calls per tactical edit/rerender. Offer deliberate retry for transient failures. On 404/410 retain the plan/results and explain reference loss; rerunning simulation must be a user action. Ignore stale responses when snapshot/team/result changes.

## Configuration and bounds

AI settings read process environment first, then ignored root `.env`, once at app creation. Existing PitchAPI settings retain their separate conventions. No frontend credentials.

| Variable | Default / allowed bound |
|---|---|
| `GROQ_API_KEY` | empty, server only |
| `GROQ_MODEL` | `openai/gpt-oss-20b`; also accepts `openai/gpt-oss-120b` |
| `AI_ENABLED` | false |
| `AI_FREE_TIER_CONFIRMED` | false; operator verifies unpaid project access before enabling |
| `AI_REQUEST_TIMEOUT_SECONDS` | 15; 1–30, shared across attempts; cancellable total transport deadline |
| `AI_RETRIES` | 1; 0–1 corrective retry |
| `AI_REQUEST_LIMIT` | 6; 1–6 attempts per process, including rejected outputs |
| `AI_MAX_CONCURRENT_REQUESTS` | 2; 1–4, nonblocking; duplicate in-flight requests fall back |
| `AI_MAX_INPUT_BYTES` | 48000; 1024–64000, prompt and full outbound JSON checked |
| `AI_MAX_OUTPUT_BYTES` | 16000; 1024–32000, streamed provider envelope/output checked |
| `AI_MAX_OUTPUT_TOKENS` | 2048; 256–4096 |
| `AI_CACHE_SIZE` / `AI_CACHE_TTL_SECONDS` | 64 / 600; 1–256 / 1–3600 |
| `AI_RESULT_SIZE` / `AI_RESULT_TTL_SECONDS` | 128 / 7200; 1–256 / 1–7200 |

Cache keys bind evidence, selected side, snapshot/result, model and prompt version. Only validated Groq successes cache. Cached responses use no new provider budget. Result retention adds serialization to simulation, with no AI call. Process caps reset on restart and are not account-wide spend protection. The explicit smoke script additionally persists six attempts across invocations. Public per-client limits, cross-worker budgets, hosting/HTTPS and applicable Groq service conditions remain release work. Free quota cannot be inferred from an API key; do not enable a paid project.

## Data-processing eligibility

Only exact independently authored server-demo snapshots qualify for external AI. For completed results, the validated simulation request's snapshot must exactly match a known authored demo; arbitrary client input labelled synthetic is ineligible. Provider-backed snapshots and results always use local summaries. No configuration flag overrides this rule. Summarization/anonymization does not establish upstream permission.

Groq receives no raw source payload, source names, player table, actual future continuation or provenance strings. Public/local responses retain provenance separately. The fixed HTTPS destination, server-only key, strict selection vocabulary and plain-text rendering reduce prompt injection risk; they do not prove tactical expertise or perfect relevance. See the [rights matrix](../feasibility/data-rights.md).

## Official provider verification - 6 December 2026

The owner switched the sole AI provider to Groq. Default model `openai/gpt-oss-20b`; `openai/gpt-oss-120b` is also accepted through `GROQ_MODEL`. [Supported models](https://console.groq.com/docs/models) lists both as production models with 131,072-token context and 65,536-token maximum completion. [Structured output](https://console.groq.com/docs/structured-outputs) documents strict JSON-schema support for both. The transport sets `response_format.type=json_schema`, `strict:true`, required fields and closed objects. Length/pattern limits are enforced by the original local Pydantic schema; the outbound schema retains structural constraints and enums. Semantic evidence validation remains mandatory.

[API reference](https://console.groq.com/docs/api-reference): fixed `https://api.groq.com/openai/v1/chat/completions`, bearer authentication, system/user messages, `max_completion_tokens`, low reasoning effort, nonstreaming completion and `choices[0].message.content` parsing. HTTPX 0.28.1 is reused; no SDK/dependency added. Truncated, refused, empty or tool-bearing responses are rejected. No external tool definitions are sent.

[Rate limits](https://console.groq.com/docs/rate-limits) documents a free-plan table; actual organization/model entitlement and limits must be checked in the Groq console. No paid plan is authorized. [Data policy](https://console.groq.com/docs/your-data) states default inference content is not retained, with reliability/abuse exceptions and optional zero-data-retention controls. Provider permission for third-party football data remains unresolved regardless of Groq's retention policy. Only independently authored nonsensitive synthetic evidence qualifies. No Google-specific terms apply to the new adapter. Real Groq access/schema/latency/quality are unverified until an authorized smoke succeeds.

## Actual executed examples

`scripts/benchmark_ai.py` writes [diagnosis request](examples/ai-diagnosis-request.json), [diagnosis response](examples/ai-diagnosis-response.json), [explanation request](examples/ai-explanation-request.json), [explanation response](examples/ai-explanation-response.json). These are executed **deterministic** in-process HTTP outputs, not Groq-generated examples. Example result IDs are content/process dependent; obtain a fresh simulation header after restart. See [Phase 4 report](phase4-report.md) for actual tests and remaining validation.
