# Groq provider migration

Owner request: use Groq instead of Gemini. Local date: 6 December 2026; recorded UTC: 2026-12-05T19:14:03Z.

Replaced the sole active provider with `GroqClient`, retaining existing HTTPX 0.28.1; no SDK/dependency change. Default `GROQ_MODEL=openai/gpt-oss-20b`; optional `openai/gpt-oss-120b`. Both support strict structured output in the [official documentation](https://console.groq.com/docs/structured-outputs). Model access/free-plan entitlement remain organization-specific; see the [current API/provider contract](ai-api-reference.md).

The adapter uses fixed `https://api.groq.com/openai/v1/chat/completions`, bearer authentication, system/user messages, `response_format` with `json_schema`/`strict:true`, bounded `max_completion_tokens`, low reasoning effort and nonstreaming completions. It parses `choices[0].message.content` and rejects truncation, refusal, tools, empty content and malformed envelopes. A structural schema projection preserves required fields, closed objects, references and enums; all original Pydantic size/pattern constraints and evidence grounding remain enforced locally. Existing deadlines, retries, cache, six-attempt budget and deterministic fallbacks remain.

Configuration now reads `GROQ_API_KEY` and `GROQ_MODEL`; old Gemini variables are not used. Successful responses identify `metadata.response_source: "groq"` instead of `"gemini"`; consumers must update this discriminator. All endpoint paths, deterministic metadata, evidence contracts and simulation result-reference headers remain unchanged. The [frontend handoff](../frontend/ai-integration-handoff.md) documents the change. No frontend source or numerical logic was edited.

Renamed the explicit smoke utility to `scripts/smoke_groq.py`. It reuses the existing ignored Phase 4 ledger and six-attempt total rather than resetting the budget when changing providers. Current Groq credentials are detected without printing them, but AI is disabled. No authenticated request or expenditure occurred. Real Groq schema acceptance, latency and tactical selection quality remain pending.

Server configuration (do not place keys in frontend code):

```dotenv
GROQ_API_KEY=<your existing server-only key>
GROQ_MODEL=openai/gpt-oss-20b
AI_ENABLED=true
AI_FREE_TIER_CONFIRMED=true
```

Set the free-tier confirmation only after verifying unpaid access; no paid expenditure is authorized. This change does not enable AI or overwrite the ignored local `.env`. Groq's retention policy does not establish upstream football-data permission: only exact independently authored synthetic evidence remains eligible for external AI. Provider-backed data still receives local summaries.

Executed validation:

| Command | Result |
|---|---|
| `.venv/Scripts/python.exe -B -m unittest discover -s tests/production -p test_ai.py -q` | 56 tests, OK, 6.480s |
| `.venv/Scripts/python.exe -B scripts/run_tests.py` | 212 tests, zero skips, OK, 19.556s |
| `.venv/Scripts/python.exe -m pip check` | No broken requirements found |
| `.venv/Scripts/python.exe -B scripts/smoke_groq.py --authorized-phase4` | Pending/disabled; zero requests |
| `git diff --check` / `git diff --cached --check` | Passed |

Three new regression tests cover nonmutating structural schema adaptation, both allowed models/Groq environment variables, and malformed completion messages. Existing transport tests were migrated to actual Groq request/response shapes. The prior Starlette TestClient deprecation warning remains; no dependency upgrade was introduced to suppress it.

**Gate: migration and offline regressions PASS; authenticated Groq validation PENDING while disabled.** No commit/index/branch operation, public deployment or Phase 5 work. Earlier Phase 4 Gemini report/measurements remain historical with an explicit supersession note.
