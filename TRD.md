# XICraft — Technical requirements and proposed design

## Phase 5F release scope (owner approved 6 December 2026)

For this submission, supported workflows are permitted live manager mode and explicitly labelled synthetic demos; manual formation, player-role and team-tactical controls; baseline/alternative simulations and comparison; Groq read-only diagnosis/explanation with deterministic fallback. Owner explicitly deferred manual substitutions during Phase5F clarification. Real historical replay, historical reveal, actual-vs-simulated analysis, additional observed-event contracts and additional AI capabilities are deferred; implementations are preserved. This approved release scope supersedes earlier mandatory historical requirements for this submission only. The owner subsequently confirmed public PitchAPI use for this non-commercial XICraft demonstration; supported live release access is authorized through the existing configuration flags, without claiming independent legal verification. Historical/substitution deferrals and the external-AI processing boundary remain unchanged.

> Current provider decision (2026-12-05): PitchAPI is approved primary for live and historical data; provider-level permission is established. Earlier provisional/provider-blocked descriptions below are historical and superseded by section17. Independent upstream clearance is not claimed.
Status: Phase 1 synthetic backend implemented for review; Phase 0D candidate accepted; PitchAPI primary approved; public-data deployment unapproved | 5 December 2026

Section 19 records the current implementation and supersedes earlier stack/model-readiness proposals. Earlier phase sections remain dated design/evidence history.

## 1. Decision status
Confirmed (C): live-first supported-minute intervention, independent historical replay, common immutable MatchState, fixed opposition policy, responsive simulation, explicit tactical rules plus statistical baseline and probabilistic engine, reproducibility, no future-data leakage, LLM outside numeric computation. Proposed (P): stack, schemas, algorithms, control vocabulary, time budgets and deployment below. Pending verification (V): license, data fields, scenario identity, coefficients, model fit, runtime, provider availability and public hosting. Phase 0B completed local historical-data and synthetic reconstruction/leakage checks; no numerical experiment, calibration or application implementation has been completed. Live extraction and public-use permissions remain unresolved; section 14 records evidence.

## 2. Architecture (P)
```mermaid
flowchart LR
  Live[LiveMatchProvider] --> Normalize[Validation and normalization]
  History[HistoricalMatchProvider] --> Normalize
  Normalize --> Snapshot[Immutable MatchState]
  Snapshot --> Rules[Tactical interaction engine]
  Rules --> Sim[Numerical simulation engine]
  Sim --> Results[Result presentation and grounded AI explanations]
  Snapshot --> AI[Read-only grounded AI diagnosis]
```
Providers acquire authorized data and expose availability, freshness and provenance. Normalization validates source semantics, reconstructs checkpoint score/players and excludes unsupported states. MatchState freezes evidence at intervention. Tactical validation and rules turn approved plans into bounded effects; the shared numerical engine owns all numbers. Presentation distinguishes facts, inference, assumptions and simulations; AI explains evidence and engine results only. The browser owns editable plans, not authoritative snapshots or results. Historical continuation is isolated behind the reveal handler. No database, queue, WebSockets, continuous synchronization, authentication or agent framework is required.

### Stack and trade-offs
| Component | Proposal | Rationale / alternative |
|---|---|---|
| UI | Next.js, React, TypeScript, SVG pitch, CSS/Tailwind if useful | Fast interactive UX; Vite SPA also adequate if deployment simpler. No 3D engine. |
| Backend | Python, FastAPI, Pydantic | Typed validation and OpenAPI, aligns with numerical ecosystem; single TS service simpler hosting but loses convenient Python model tooling. |
| Data/model | Local versioned JSON bundles; NumPy; optional pandas for offline ingestion | Reproducible small dataset; avoid runtime database. Standard-library RNG possible but benchmark throughput. |
| AI | One server-side provider adapter; Groq strict structured output | Typed interpretation; provider/model availability must be tested; no multi-agent orchestration. |
| Testing | pytest, frontend typecheck/unit tests and Playwright smoke | Separate model invariants from UI and public journey. |
| Hosting | Static-compatible Next.js frontend plus Python HTTPS service, or single container serving built frontend and API | Prefer simplest verified public deploy path, same-origin if possible. Vercel + Cloud Run candidates, not commitments. |

Pin supported versions and lockfiles after compatibility and deployment checks. No reliance on paid infrastructure or unverified free tier.

## 3. Sources, licensing and verification (V)
| Candidate | Intended use | Verification gate |
|---|---|---|
| Hudl StatsBomb Open Data | Primary: curated match metadata, events, lineups; selected matches have 360 data | Official repository lists these files; inspect actual fixture and schema/version. Read license and required attribution; explicitly assess hiring demo, hosting, derived artifacts, redistribution and external AI processing. |
| Metrica Sports sample data | Optional tracking sample for feasibility research only | Inspect official repo, terms, match identity and field alignment; do not combine unrelated samples with named historical matches. |
| Apify Actors | Primary live feasibility candidate; no Actor approved | Phase 0B must verify fields, latency, costs, Actor terms, underlying-source terms and intended public display/redistribution/external processing rights. Apify access alone grants no assumed republication permission. |
| Sportmonks / API-Football | Alternatives only | No parallel implementation or silent provider substitution; selection requires owner decision and equivalent verification. |

Open access does not automatically imply unrestricted public redistribution. Do not commit raw files or publish derived bundles until terms are recorded and compatible. If ambiguous, obtain permission or choose a compatible alternative. Attribution wording and logo requirements follow actual license, not assumptions. Do not use team crests/photos without rights. Record URL, commit/tag, downloaded UTC, SHA-256, schema, terms URL, approval scope, transformation version and retained event IDs. No live API claims before integration.

Required scenario inspection: match and team IDs, kickoff/date, regulation periods, event IDs/order/time, team/player/type, shot outcome and xG if present, starting lineup and formation, substitutions/cards before cutoff, score reconstruction including own goals/penalties, orientation/coordinates, pass/pressure fields if used. Determine exact halftime boundary from period semantics (including first-half added time); reject extra time, incomplete or inconsistent fixture and unsupported reduced-player configurations. Optional 360 is not continuous tracking and must not be required.

## 4. Preprocessing and leakage prevention
Offline script loads pinned source, validates IDs/schema, normalizes event order by period and source sequence, normalizes coordinates only after verifying provider conventions, then splits at the validated intervention boundary (halftime is a proposed initial replay checkpoint). Derive current players/formation from starting XI and prefix substitutions/tactical changes if available; otherwise label inferred roles. Reconstruct score using validated event semantics and reconcile offline; no final score in prefix metadata. Produce separate prefix and reveal manifests; strip final score, future substitutions, post-checkpoint event aggregates, full-match ratings and future-derived positional labels. Audit lineup metadata that may contain final minutes/positions. Training/prior data must precede scenario kickoff, or use explicitly assumed neutral priors; exclude target match from prior fitting. If pre-trained provider xG is used, disclose unknown historical model-training cutoff; do not claim strict point-in-time provenance for that external estimate. Avoid famous final-result leakage in UI and AI: prompt forbids outside match knowledge; validate evidence IDs, avoid sending match names where unnecessary; cannot guarantee pretrained model has never seen match. Reveal response must never enter client simulation config or AI payload. Test with altered suffix and final metadata: prefix hash and simulation/AI request unchanged. Inspect client network/assets for unrevealed outcome; this is an educational replay, not anti-cheating security against deliberate external lookups.

## 5. Domain contracts (P)
All identifiers stable strings; enums closed; JSON schema versioned. Example shapes (illustrative, not data):
```text
Scenario {id, schema_version, source_version, kickoff, checkpoint,
          controlled_team_id, opponent_id, score, on_pitch, default_plan,
          opposition_profile, observations, derived_metrics, provenance}
Checkpoint {period, elapsed_seconds, last_event_index, remaining_minutes}
Player {id, display_name, eligible_roles[], observed_role?, profile_features,
        evidence_ids[], feature_quality}
Plan {formation_id, slots:[{slot_id,player_id,role}],
      pressing:low|medium|high, width:narrow|balanced|wide,
      tempo:slow|balanced|fast, line:deep|medium|high,
      instructions:[{player_id,instruction}]}
OppositionProfile {formation_id?, tactical_features, feature_quality,
                   evidence_ids, policy_version}
Evidence {id, metric_or_event_type, value, units, source_event_ids, category}
RunSpec {scenario_id, plan, seed, model_version, n_runs}
Result {run_id, scenario_hash, config_hash, model_version, seed, n_runs,
        baseline, alternative, deltas, rule_trace, representative_replay,
        assumptions, warnings}
```
Result probabilities always from controlled-team perspective; include expected additional goals for both sides, final score distribution and shots if modeled. Every metric identifies units, horizon and category. Baseline default controls must reflect observed/inferred original approach or explicitly neutral assumptions, not falsely assert knowledge of manager instructions. Formation templates proposed: 4-3-3, 4-2-3-1, 4-4-2 plus actual formation if supported. Unique player per slot, exactly eligible on-pitch set, one goalkeeper, legal role combinations, no substitutions in initial MVP. Choose matches that support 11-player checkpoints. Coordinates denote nominal role positions, not inferred continuous tracking. Player profiles use only verified prior/prefix features with shrinkage; unknown attributes use team/role neutral prior. No invented player ratings.

## 6. Proposed simulation methodology (P, requires Phase 0 gate)
Use a small discrete-time shot-generation model, not a physics engine. Model remaining regulation horizon from the frozen supported minute (period-aware elapsed time and added-time treatment require 0B/0C verification; no unconditional 45-minute horizon). Initial score immutable; no replay of actual future. Estimate baseline shot rates and chance quality separately for each team with shrinkage toward earlier-match pooled priors. For team t, illustrative rate estimator:

`lambda_t = (shots_prefix_t + k * prior_shots_per_min_t) / (minutes_prefix + k)`

`q_t = (sum_xg_prefix_t + m * prior_xg_per_shot_t) / (shots_with_xg_t + m)`

Use sum only across shots with xG; validate coverage. k and m are prior exposure and pseudo-shot count, not fixed facts. Handle zero observations with priors, missing xG with explicitly labeled prior or exclude. If rates are fitted, use chronological held-out fixtures; no target-match future. If only assumptions are available, label model illustrative and do not claim calibrated predictions.

Encode formation and instructions into feature deltas relative to default plan: central/wing occupation, attacking support, pressing demand, back-line exposure, midfield cover, overlap, tempo. Opponent features are immutable. For each side, use a bounded multiplicative rate effect and bounded quality effect, for example:

`log(lambda_alt/lambda_base) = clip(sum(rule_rate_effects), -B_rate, B_rate)`

`logit(q_alt) = logit(q_base) + clip(sum(rule_quality_effects), -B_quality, B_quality)`

No arbitrary chosen values may be represented as empirically estimated coefficients. Phase 0 selects bounds and coefficient provenance, logs sensitivity and rejects unjustified effects. Relative deltas make exact baseline equality possible. Rules should model interactions, not blindly reward aggression:

| Illustrative interaction | Expected direction conditional on opponent |
|---|---|
| High press vs vulnerable build-up | More controlled-team chances; exposure if bypassed |
| Higher line vs direct attack | More opponent transition opportunity; may compress midfield |
| Width vs narrow block | More wide access; central support may decline |
| Fullback overlap with weak cover | More attacking support and opponent counter risk |
| Tempo increase | More opportunities, potentially lower chance quality |

Directions are hypotheses; validate using fixture tests and documented tactical reasoning, not causal inference. Do not double count a role change in multiple overlapping feature terms. Explain applied rule IDs, inputs, signed effects and caps. Tactical compatibility hard errors block; risk warnings allow experimentation. Fixed opponent policy still produces different shot rates and outcomes through interaction; no hidden formation or strategy updates. Initial proposal uses constant rates over remaining horizon, without score-dependent adaptation, fatigue, injuries, cards or substitutions; disclose limitation. Add state effects only if separately approved and validated.

For each simulated minute, draw shot counts per team from Poisson(rate), then goals from Bernoulli(chance quality) for each shot; chronological events sorted with deterministic tie handling. Chance quality is mean probability, not observed future xG. Distribution of final score is checkpoint score plus simulated goals; shots/goals reconcile. Independent conditional shot processes simplify football dynamics; disclose omission of possession chains and correlations. Do not output possession or heatmaps unless explicitly modeled and validated. Use paired common random uniforms per run/team/minute/event with fixed stream indexing or inverse-CDF coupling to reduce comparison noise; do not simply reseed divergent draw sequences. If coupling too expensive, choose documented deterministic independent streams, but preserve no-change equality by reusing baseline results. Representative replay uses fixed run index (e.g. 0) chosen before outcomes, never cherry-picked. Aggregate Monte Carlo W/D/L, expected goals and quantiles. Proposed 2,000 runs, subject to latency and sampling error: worst-case marginal probability Monte Carlo SE about 1.12 percentage points at N=2,000, not total model uncertainty. Report run count and distinguish sampling variation from structural uncertainty. Seed, RNG algorithm/version, config, bundle hash, model/coefficient version and library lock recorded; reproducibility within pinned environment.

### Feasibility gate (not executed)
Before frontend investment, inspect one licensed fixture; compute prefix and priors; run default twice, alternate formation, high press, overlap and neutral edits; assert no-change equality, probability normalization, score reconciliation, immutable opposition and suffix invariance. Check plausible directional response under contrasting opposition fixtures, both teams' rates, sensitivity at zero/low/high coefficients, extreme bounds, and multiple seeds. Check that no universally dominant tactic emerges in test scenarios; failure is reason to revise, not proof of realism. Benchmark proposed run count. Compare held-out historical outcomes/rates where feasible using Brier/log loss for WDL and aggregate goal/shot error, with chronological splits and simple baseline. Small sample cannot validate causal counterfactuals; no calibration claim without adequate evidence. If no suitable priors, keep explicitly illustrative model and seek owner approval. Phase 0 must record actual outputs, commands and limitations in PROGRESS.md.

## 7. AI design (Phase 4 supersedes earlier interpretation proposal)
Single read-only service for diagnosis and simulation explanation. Trusted server snapshots and retained completed results build categorized evidence. Groq selects and orders allowed evidence IDs within task-specific sections; strict Pydantic and semantic validation enforce section membership and mandatory qualifications. Backend-authored text owns facts, directional claims, uncertainty and numbers. No free-form chat, executable patches, tactical mutation or automatic simulation. Users make every tactical change manually. P1 tactical review is deferred; natural-language configuration is P2.

Transport uses existing HTTPX, fixed Groq HTTPS endpoint, structured JSON output, server credentials, input/output caps and a shared attempt budget. Only exact server-authored synthetic checkpoints qualify for external AI; provider-backed and arbitrary client contexts return deterministic summaries. AI requests have independent concurrency, deadlines and bounded retries, separate from simulation. Successful validated responses cache by evidence hash, controlled side, model and prompt version. Process-local completed results are retained as serialized copies with capacity/TTL limits. See docs/backend/ai-api-reference.md for the implemented contract and data-processing boundary. Real provider quality must be demonstrated separately; mocked success is not real AI validation.

## 8. API contracts (P)
| Method/path | Request | Response |
|---|---|---|
| GET /api/v1/scenarios | none | prefix-only summaries |
| GET /api/v1/scenarios/{id} | id | Scenario |
| POST /api/v1/diagnose | scenario_id | grounded diagnosis/status |
| POST /api/v1/interpret | Deferred P2; no MVP endpoint | Former proposal superseded by manual-only Phase 4 scope |
| POST /api/v1/validate | scenario_id, plan | valid flag, errors, risk warnings |
| POST /api/v1/simulate | RunSpec | Result (baseline + alternative) |
| POST /api/v1/explain | validated run reference/spec | grounded explanation/status; server recomputes or bounded-cache retrieval, never trust client metrics |
| POST /api/v1/reveal | scenario_id, run reference | isolated actual continuation; validate successful run token or recompute proof; UX gate not strong anti-cheat |
| GET /health | none | service readiness, no secrets |

Reject unknown fields, oversized text, unsupported seed/run count and invalid IDs. Error envelope `{code,message,field_errors?,retryable,request_id}`. 422 invalid config; 404 missing fixture; 429 limits; 503 service failure. AI fallback response explicitly marks degraded status. No arbitrary file paths or remote fetch. Bound run count and concurrency. Public API docs may be disabled if desired; no secrets in browser. Use HTTPS, explicit CORS if cross-origin, server env variables, rate limits and budget caps. Verify hosting timeout and cold starts.

## 9. Frontend state
Scenario loaded by ID; reducer or equivalent typed state for original plan, editable plan, read-only AI analysis, validation, active request, result fingerprint, reveal and error. Immutable edits; keyboard selection alternatives to drag. Abort or ignore stale requests. AI never applies edits; no action-confirmation or Apply AI Changes workflow. Use SVG pitch with role labels, event list, comparison bars, methodology drawer and representative timeline. Render observed vs derived vs assumed vs simulated labels; avoid using actual result as baseline. No fabricated images or metrics. Accessibility and mobile checks per PRD.

## 10. Tests and operational acceptance
- Data: schema, score reconstruction, IDs, halftime stoppage, substitutions, own goals, missing fields, suffix mutation, prior chronology and license manifest.
- Rules: every enabled control mapped, role validation, no-op, interaction signs, caps, opponent invariance, unsupported situations.
- Simulator: deterministic seeds, score conservation, nonnegative finite rates, probabilities sum to one, analytic simple Poisson comparison, bounds, sensitivity, concurrency/latency.
- AI: schema/semantic validation, evidence grounding, no future leak, injection, unsupported patches, provider fallback and real success smoke.
- API/UI: contract errors, stale requests, reset, no early reveal in assets, result consistency, keyboard and mobile, actual public URL smoke. Report measured results and exact commands; no invented tests or benchmarks.

## 11. Repository layout (deferred)
Phase 0A contains only AGENTS.md, IDEA.md, PRD.md, TRD.md, README.md, PROGRESS.md, .gitignore and .env.example at the existing repository root. Frontend/backend, preprocessing and data directories are deferred until feasibility and architecture approval. No scaffolding or dependencies yet.

## 12. Existing reference inventory and verification limits
- [Hudl StatsBomb Open Data repository](https://github.com/hudl/open-data) — official file layout and attribution guidance; prior draft records a 2026-12-05 check, not reverified in Phase 0A. License and exact fixture contents remain Phase 0 blockers; use repository-linked specifications and license then.
- [FastAPI features](https://fastapi.tiangolo.com/features/) — validated models/OpenAPI; prior draft records a 2026-12-05 check, not reverified in Phase 0A.
- [Next.js App Router](https://nextjs.org/docs/app) — framework capabilities; prior draft records a 2026-12-05 check, not reverified in Phase 0A.
- [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) — schema-based output capability; prior draft records a 2026-12-05 check, not reverified in Phase 0A; semantic correctness and model access still require tests.
- [NumPy Generator](https://numpy.org/doc/stable/reference/random/generator.html) — seeded numerical sampling API; prior draft records a 2026-12-05 check, not reverified in Phase 0A; pin version for reproducibility.
- [Metrica sample data](https://github.com/metrica-sports/sample-data) — candidate reference only, not inspected in this drafting stage.

The mathematical design is a proposed engineering model, not a validated football forecasting method. Exact data access, coefficients, provider model, runtime and deployment must be finalized in Phase 0. If any critical gate fails, revise TRD/PRD with explicit owner approval rather than silently changing scope.

## 13. Live provider contract and operations (P)
Candidate links from the owner brief; none inspected or tested in 0A:
- https://apify.com/zen-studio/sofascore-scraper
- https://apify.com/scrapesage/sofascore-scraper
- https://apify.com/scapypuppy/football-soccer-scraper
- https://apify.com/cliqtomedia/sports-scores-scraper

All capabilities, response schemas, pricing, access and rights remain pending Phase 0B verification. Do not scrape or bypass source restrictions.

Proposed LiveMatchProvider operations: discover_live(query) returns source summaries and retrieval metadata; retrieve_context(provider_match_id) returns authorized raw context or typed error; normalize(context, cutoff) returns validated MatchState or completeness errors. HistoricalMatchProvider loads pinned permitted fixtures and produces the identical contract with an isolated reveal reference. Normalization is independently testable; provider responses never flow directly into simulation. Errors distinguish auth, quota, rate limit, timeout, unavailable, unsupported and invalid/incomplete data; include retryability without secrets.

### Unified MatchState (preliminary, versioned)
```text
MatchState {
  schema_version, internal_match_id, mode:live|historical,
  provider, provider_match_id, competition, teams,
  status, period, elapsed_seconds, added_time?, intervention_boundary,
  score:{home,away}, reported_starting_formations,
  verified_current_formations?, starting_lineups, current_on_pitch,
  substitutions[], dismissals[], checkpoint_statistics,
  retrieved_at_utc, provider_updated_at_utc?,
  field_quality:{field_path:{source_ref,evidence_ids,observed_at?,
    category:observed|derived|inferred|assumed,completeness,warnings}},
  provenance:{source_revision?,response_hash,normalizer_version,rights_ref},
  snapshot_id, snapshot_hash, modelling_assumptions[]
}
```
Null/unavailable is distinct from an observed zero; empty events mean none only when coverage is verified complete. Fields include units and temporal coverage. Starting formation never implies current formation. Reconstruct players only with sufficient ordered substitutions/dismissals or verified current sets; reject inconsistent identities, incomplete lineups, unsupported player counts, extra time/shootouts and unsupported elapsed-time semantics. Explicitly neutral role/team priors are modelling assumptions, never fabricated player observations. Supported statuses/minutes and field minimums require 0B evidence and 0C engine validation.

Freeze the entire validated state when control begins; controlled_team_id is either participant and opposition policy is derived/frozen for that branch. RunSpec must bind snapshot_id/hash, controlled_team_id, plan, model/config versions, seed and run count; Result records those references. The legacy Scenario shape in section 5 is a scenario/plan wrapper around MatchState, not a second simulation input contract. Both modes use the same engine adapter. Live refresh creates a candidate new snapshot; it cannot mutate existing branches. Exclude every event after intervention, including late-arriving future events and future-derived aggregates. If temporal coverage cannot be established, block or explicitly mark unsupported rather than consume future information. Suffix mutation and later-provider-response tests must leave snapshot hash, AI payload and results unchanged.

### Retrieval, budget and security strategy (proposed)
Use server-side, bounded in-memory caching keyed by provider/fixture/query and normalization version; TTL, stale threshold and capacity chosen from 0B measurements. Deduplicate concurrent equivalent requests. User-initiated refresh uses cache policy and server limits; no polling in P0. Show retrieved/provider times and unknown provider age; stale context may be shown with warning but new simulation eligibility requires a documented freshness rule. Never silently use stale data as current.

Before any paid call, establish owner-approved experiment and daily credit/currency caps, maximum Actor runs/items, concurrency and cache policy. Track estimated and actual usage; fail closed when cost cannot be bounded, quota is exhausted or cap reached. Values remain pending; no paid consumption authorized in 0A. Use bounded timeout, at most one transient retry with backoff and deduplication; do not retry auth/quota/unsupported errors automatically. Preserve immutable branches during failures and offer independent bundled replay. No provider substitution without approval.

APIFY_API_TOKEN remains server-only, loaded from ignored local environment; redact credentials and raw payloads in logs. .env.example contains placeholders only. No browser token, arbitrary fetch URL or unapproved source transmission to AI. Verify storage/caching, public display, redistribution and external processing permissions separately for Actor and underlying source. Missing permission blocks that source; seek a decision rather than bypassing restrictions.

Proposed API additions: GET /api/v1/live-matches (on-demand discovery); GET /api/v1/live-matches/{id} (validated candidate context); POST /api/v1/snapshots (freeze supported context and chosen team). Existing scenario endpoints serve historical bundles. Diagnosis, interpretation, validation, simulation and explanation resolve server-owned snapshot references; reveal is historical-only. Paths and exact schemas await 0C finalization.

Phase 0B establishes legal and technical data feasibility for both modes, with bounded authorized calls only after gate approval. Phase 0C tests numerical feasibility across supported intervention times, missing statistics, fresh/stale states, both controlled sides and no-change equality, then finalizes stack/deployment and contracts. A failed live gate does not silently remove live P0.

## 14. Phase 0B evidence and unresolved gate
The [Phase 0B report](docs/feasibility/phase0b-report.md) supersedes earlier pending-verification descriptions only where measured evidence is recorded. Overall gate is BLOCKED, not a full PASS; no Phase 0C authorization inferred.

- Apify account metadata confirmed FREE tier, $5 monthly credits; Zen build 0.0.25 has documented live/statistics/lineup/incident inputs and FREE pricing .00199/result + .00079/details. No Actor run or live sports response acquired because source extraction prerequisites were not met. Source terms and no extra owner permission prevent clearance; output paths are documentation-only. Scapypuppy's named metadata path returned 404/default-build 403. See [Actor comparison](docs/feasibility/actor-comparison.md).
- Measured monthly usage reconciliation: .00015681516379117966 USD external transfer, zero Actor runs; budget remaining about .249843 USD at observation, subject to delayed billing. Runtime/latency/freshness remain unmeasured. Shared cache/deduplication/manual refresh remain proposals; no infrastructure built.
- Actual pinned StatsBomb events/lineups verify three 11v11 halftime checkpoints. Recommended technical primary Germany-Japan 3857284, backup Argentina-Saudi Arabia 3857300; no release fixture approved. Source revision 4b73468fc5b0f1950f9f66fada70ad3a4f9327cb, research normalizer phase0b-research-1. Local research-only data stays ignored; no public bundle approved. Exact fields, hashes and limitations in [fixture findings](docs/feasibility/historical-fixture-selection.md).
- Preliminary [MatchState mapping](docs/feasibility/matchstate-mapping.md) adds observed/derived/assumed/unknown per-field status, clock granularity, incident completeness and quality eligibility. Earlier schema remains a proposal, not an implemented contract. Full raw-source hashes belong to acquisition audit, outside semantic checkpoint/AI hashes; post-match lineup position intervals must be stripped. Prefix mutation tests cover full-match scores/status and future event links; they do not prove production isolation or engine behavior.
- Starting formations and role positions are not verified current formations. Possession sequence counts are not time possession. Optional historical xG cannot be required silently for live. No player ratings/attributes invented; priors/horizon and control feasibility belong to 0C.
- Source rights distinguish local research, public analytic findings, raw display/bundle redistribution and external AI summaries. StatsBomb allows noncommercial analysis with credit/logo but the exact public sandbox/replay/AI use remains pending. Sportmonks/API-Football investigated after owner authorization; conflicting Sportmonks support/terms and API-Football publication disclaimer require clarification. No alternate provider selected or integrated. See [rights matrix](docs/feasibility/data-rights.md) and [alternatives](docs/feasibility/alternative-providers.md).
- Proposed AI boundary: instruction parsing uses user-authored tactics/action vocabulary; explanations use authoritative engine outputs; real-source diagnosis uses only separately permitted non-reconstructive summaries. No AI call made. A summary is not automatically exempt from source restrictions.

Twenty-two feasibility tests passed (synthetic cases plus actual local historical projections); tests skip actual-source cases when ignored files are unavailable. Standard library only for retained code/tests. pypdf 6.4.1 installed solely under ignored tmp/pdf-tools to read source agreements/specs; no application dependencies installed. Preserve stack/model as proposals. Resolve 0B data/rights and get report review before 0C or implementation.

## 15. Phase 0B.1 targeted recovery evidence
See [provider recovery](docs/feasibility/phase0b1-provider-recovery.md). Earlier Phase 0B conclusions are preserved as historical evidence; no production adapter/engine or approved stack changes. PitchAPI is a new investigated candidate, not a silently selected replacement.

Ten owner-authorized Free GETs returned 200; observed 77 competitions and live confirmed 11v11 for m_3h5Ibi. Two first-half snapshots advanced 1921 -> 1994 elapsed seconds; cache ages 3/2 seconds are provider observations, not independently known event freshness. Min/median/max local latency 338/393/954ms. All ten attempts consumed, no retry/paid actions. Date listings inconsistently marked that match not_started and omitted it from played, so reliable live discovery remains unresolved.

Completed m_1zqjaw has confirmed starting XIs/bench, kickoff formations, FirstHalf events/statistics/shot xG. Research reconstruction gives halftime 2-1, one valid prefix substitution, 11v11 and 8/4 shots reconciled to first-half totals. Poisoned future/final fields leave prefix/hash unchanged. Germany-Japan 3857284 remains the prior technical candidate; no public fallback replacement approved.

MatchState draft refinements proposed: source-reported vs locally reconstructed current players; source period/added-time semantics and clock granularity; lineup formation at kickoff distinct from current; required stable player/team IDs beyond weak OpenAPI required lists; event-order quality when no IDs/seconds exist; duplicate statistic keys across groups; separate first-half stats from full-match aggregates. Only 1H live clock and no-live-incident state sampled; positive dismissals/general event ordering remain unverified. No numerical horizon/prior/calibration claim.

PitchAPI published terms permit provider-level publication/redistribution/derivatives without mandatory credit, but upstream source/authority is not established. Free-history wording conflicts; conservative coverage is current/previous season. External AI summaries remain a proposed minimized boundary subject to upstream scope. No raw bundle, images or source-data AI call approved. Rights gate remains blocked and no P0 removed.

Independent synthetic Phase 0C design is ready to specify fictional teams/players, valid plans, immutable opposition/checkpoint, explicit assumed priors/horizon and reproducibility metadata; existing Q0 example is ineligible and incomplete. No synthetic numerical experiment or complete simulation fixture implemented here. Owner review and phase authorization remain required.

## 16. Phase 0C synthetic numerical evidence (current)

Latest owner authorization permits independent synthetic numerical feasibility despite the blocked data gate. PitchAPI is provisional primary pending owner confirmation/public-use authority; this supersedes earlier provider priority, not rights restrictions. Live and independent historical replay remain P0. PRD scope unchanged.

Experimentally verified: frozen provider-independent research contracts, six authored fictional scenarios, role-validated plans, explicit missing evidence, shrinkage baselines, contextual rate/quality deltas, fixed opposition, paired shot Monte Carlo and independent goal-Poisson reference. 56 tests pass locally (22 retained +34 new); E01-E12 internal assertions pass. Numerical model/version synthetic-shot-0c.1; schema synthetic-matchstate-0c.1; CPython3.13.15 standard library only. Research dataclasses are not finalized production API contracts.

Uncalibrated assumptions: default priors .12 shots/min and .10 conversion; shrinkage45 pseudo-minutes/10 pseudo-shots; independent constant shot rates; nine heuristic rule families; role-feature weights; log-rate/logit-quality caps .5/.6 and parameter bounds. Exact equations and coefficients are in the [methodology](docs/feasibility/simulation-methodology.md) and [registry](docs/feasibility/tactical-rule-registry.md). AI produces no numbers. Existing scores and horizon are preserved; representative timeline is run0, not cherry-picked.

Measured local comparison latency and full results are in the [Phase 0C report](docs/feasibility/phase0c-report.md). 2000 runs is a provisional interactive experiment default, not a deployment SLA. Paired Monte Carlo SE describes sampling noise only. Mathematical correctness and internal consistency pass; empirical predictive/causal validity is unestablished. A1980-case search finds3-5-2 best in all six scenarios and sensitivity reverses a high-line result. Current rules are not approved production recommendations. The [sensitivity report](docs/feasibility/coefficient-sensitivity.md) proposes a small corrective opportunity-budget experiment, not a hidden retuning.

Gate: numerical research PASS awaiting owner review; production tactical readiness NOT APPROVED; public provider-data deployment BLOCKED. No production stack/deploy decision inferred. The [roadmap](docs/feasibility/implementation-roadmap.md) is proposed effort only, subject to actual remaining36h budget. No further acquisition, external AI payload or phase advance authorized by these findings.

## 17. Owner-approved PitchAPI selection (current authority)

PitchAPI is the owner-approved primary provider for both live and historical match experiences. Provider-level usage permission is ESTABLISHED under [PitchAPI Terms of Use](https://pitchapi.dev/terms), version last updated 29 November 2026, verified 5 December 2026. The published grant covers commercial use, research, publishing, redistribution and derivative works without field-of-use limits or mandatory provider attribution. Independent third-party upstream rights verification has NOT been completed; that remains a separate residual uncertainty, not a reason to reopen provider selection or delay independent synthetic simulation.

Retain server-only credentials, ignored raw/local data, bounded requests, data minimization and immutable prefix-only snapshots with future-data leakage tests. Avoid unnecessary raw dataset redistribution and third-party crests, photos, editorial text or other copyrighted assets. Prefer minimized derived tactical summaries and engine-owned evidence for external AI; this preference does not certify independent upstream permissions or authorize sending raw payloads. Apify, Sportmonks and API-Football are inactive alternatives; no automatic fallback or renewed exhaustive provider search.

The observed date-list `status=played` discrepancy is a non-blocking provider issue requiring investigation; it does not overturn provider approval or establish that no live matches exist. Prefer the dedicated live discovery endpoint where available and appropriate, then validate selected matches through `GET /v1/matches/{id}/live`. The inspected [live reference](https://pitchapi.dev/docs/live) and [OpenAPI](https://pitchapi.dev/openapi.json) document the per-match snapshot, not a separate live-list discovery route. Confirm the dedicated discovery route/schema during integration rather than invent a path or claim it tested. Do not rely solely on the inconsistent date filter. Manual/on-demand refresh remains P0; no SSE, polling expansion or additional API requests implemented here.

This owner decision supersedes earlier requirements to resolve upstream uncertainty before continuing independent numerical development. It does not bypass specific known restrictions, authorize restricted assets, approve a release fixture/raw dump, or constitute public deployment approval. Retain provenance, terms version/verification date, source response hashes, normalization versions and assumptions. Recheck applicable terms if they change. Existing StatsBomb/source-specific restrictions remain attached to those inactive research sources, not transferred to PitchAPI.

Phase0C synthetic numerical feasibility is already complete (56 tests, E01-E12). No repeat acquisition, new provider search or duplicate numerical experiment is needed for this documentation decision. The recorded formation bias and sensitivity limitations remain unchanged; stop at the Phase0C review boundary before production implementation.

## 18. Phase 0D hardened model candidate (current numerical proposal)

Owner accepts0C mathematical feasibility, authorizes0D research hardening, not Phase1. Candidate synthetic-shot-0d.1 / role-budget-0d.1 replaces unpriced formation bonuses with conserved allocation, normalizes mentality/tempo initiative and consolidates nine rule families into five. Shrinkage priors, supported regulation checkpoints, fixed opposition, signed bounds, paired streams and2000-run default remain. Exact equations/coefficients, all assumptions, payload and remaining overlaps: [methodology](docs/feasibility/simulation-methodology.md), [registry](docs/feasibility/tactical-rule-registry.md), [hardening report](docs/feasibility/phase0d-model-hardening.md).

Verified:80 tests (56 unchanged+24new) pass; original E01-E12 reproduced, original result artifacts preserved;4620 candidate catalog evaluations; local nominal plus analytical sensitivity remains below1second. Candidate rankings vary by context; sign reversals survive noise elimination and are explicitly classified. E04 original positive-width-against-narrow assertion FAILS under resource conservation, while context ordering passes; this revised hypothesis needs owner review, not silent adoption. No calibrated predictive or causal validity established.

Candidate sensitivity uses27 analytical coefficient perturbations (+/-25% engineering assumptions, not confidence), bound to snapshot/plan/config/coefficient/implementation hashes. Missing/partial evidence overrides directional interpretation to insufficient evidence. Candidate comparisons require a trusted snapshot digest and fixed shrinkage estimator; production must resolve snapshot authority server-side, not trust client-supplied hashes. Compact explanation-0d.1 builder separates engine-owned numeric effects, sampled deltas/SE, analytical sensitivity and uncertain interpretations. No external AI integration or production semantic validator implemented.

Legacy compare default is retained for research reproducibility; Phase1 must explicitly adopt an approved candidate version, not accidentally select legacy rules. Current implementation accepts independently synthetic evidence only; production provider mapping is not inferred. PitchAPI approval/provider permission and residual upstream uncertainty remain exactly as section17. Public provider-data deployment unapproved. No new provider calls, data, dependencies, product scope or production application work. Gate:0D hardening complete/recommended for owner review with disclosed E04 hypothesis failure and structural limits; stop before Phase1.

## 19. Phase 1 implemented backend (current authority)

The owner's Phase1 brief accepts the hardened0D candidate as an explicitly uncalibrated exploratory model, including the failed positive-width hypothesis. No further standalone feasibility phase is required. Phase1 is implemented for review; Phase2 is not started. This supersedes earlier “candidate awaiting review” and “production unstarted” statements above, preserving them as phase history. PitchAPI remains approved primary; independent upstream uncertainty and public provider-data deployment gate remain unchanged.

Production stack: Python3.13 (tested3.13.15), FastAPI0.141.1, Pydantic2.13.5, Uvicorn0.35.0; exact direct/transitive pins in backend/requirements.txt and requirements-dev.txt. pip/venv is the sole package-management approach. No NumPy is required: the approved standard-library kernel is reused unchanged in scripts/feasibility/simulation, explicitly selecting CandidateCoefficients. This avoids a second mathematical implementation; packaging must retain that kernel directory. HTTP transport, application service, domain, API contracts, catalogue, configuration and synthetic fixtures are separate small backend/app modules. No database, authentication, queue, provider integration, external AI, UI or deployment.

Production model xicraft-experimental-v1 retains numerical/RNG namespace synthetic-shot-0d.1 for exact seeded parity. Frozen MatchState/TeamState/PlayerState/TacticalConfig/OppositionProfile models validate recursive tuple state,11v11, role assignments, clocks/scores/provenance and optional evidence. Starting/current formations remain distinct; no verified current formation or player ability is fabricated. Client input is synthetic-only; provider claims/extra fields/parameter overrides are rejected. Full production-context and numerical-projection hashes are distinct and documented. Phase2 must establish trusted server-side provider snapshots before live/historical inputs can be enabled.

Six capabilities: GET /health; GET /api/v1/catalog/tactics; GET /api/v1/demo/scenarios; GET /api/v1/demo/scenarios/{scenario_id}; POST /api/v1/simulations/validate; POST /api/v1/simulations. OpenAPI includes typed requests, responses and common errors. Synthetic scenarios are halftime trailing/compact S02 and minute65/direct-counter S04. Both sides work. Comparative results include unchanged candidate rates/quality, distributions, effects,27-case sensitivity and sampled run0 timeline with running score. Typed explanation-v1 is built from bound engine results; actual AI processing/semantic validation remains future work.

Default2000 runs/seed20261205; API limit10000 (research allows100000), uint64 seeds. Server-owned SimulationConfig freezes priors/coefficients/clock/sensitivity. Default64KiB streamed-body limit, two simultaneous simulations per process, generic structured failures and explicit-origin CORS (none by default). Environment XICRAFT_MAX_BODY_BYTES/XICRAFT_MAX_CONCURRENT_SIMULATIONS/XICRAFT_CORS_ORIGINS controls deployment limits, not coefficients. No `.env` loading, source credential requirement, request persistence or payload logging. Public rate limits, cross-worker controls/HTTPS and public deployment remain gated.

Executed verification:115 tests pass (80 unchanged +35 production), zero skips locally; exact full-output parity, all supported formations/instructions, both sides, conservation/ledger/timeline consistency, analytical agreement, failure/redaction/limits and outbound-network denial. Fresh pinned install/pip check pass. Real Uvicorn HTTP smoke passes, including the documented compressed PowerShell request. Local2000-run API median .118447s; service .154032s, separately measured/noisy; no hosted SLA. Original0D nominal+sensitivity .130770s remains historical context, not proof of regression or speedup. No empirical validity is established.

Current contracts, examples, intentional transport/resource differences, benchmark caveats, acceptance matrix and remaining gates: [API reference](docs/backend/api-reference.md), [configuration](docs/backend/model-configuration.md), [Phase1 report](docs/backend/phase1-report.md). Gate PASS for Phase1 backend foundation; stop for owner review before Phase2. Real licensed historical replay and live integration remain P0 and are not satisfied by fictional fixtures.


## 20. Phase 2 implemented provider and replay boundary

Owner accepts Phase 1 and authorizes Phase 2 only. `provider.py` owns HTTPS HTTPX transport, header authentication, timeouts, bounded retries/request budget, sanitized errors, accounting and bounded serialized single-flight caches. Existing exact HTTPX pins are promoted from development to runtime; no SDK or new package version. `normalization.py` projects source fields into frozen `ProviderMatchState`; the numerical kernel accepts an additional `checkpoint` evidence tag, with no equation/coefficient/RNG change. Existing synthetic requests cannot claim provider provenance or checkpoint evidence. Provider-specific behavior remains outside `engine.py`.

`matches.py` owns per-match live orchestration, prefix-only historical preparation, integrity-checked local bundle loading and the snapshot registry. Current live endpoint is one provider document; no cross-endpoint score/stat/event merge or atomicity guarantee. Provider stale/unknown freshness blocks snapshot eligibility. Unknown upstream update time remains null. Only supported regulation clocks, catalogue starting formations, reconciled score/event history and confirmed/reconstructed 11v11 sets are accepted. Starting shapes and assumed nominal substitute slots are not verified current formations/positions. Neutral tactical policy/team profiles and baseline priors remain explicit assumptions. Live aggregate xG is not used as full coverage without shot-level evidence.

No dedicated live-list path is present in the current official OpenAPI. Discovery verifies at most five current-UTC-date kickoff/status candidates with the per-match live endpoint; date/all and date/played are demonstrably inconsistent. Return `partial=true`, counts, coverage limitations and `NO_LIVE_MATCHES_VERIFIED` rather than claiming no ongoing fixtures. This bounded discovery behavior is a disclosed Phase 2 implementation choice requiring review, not a complete coverage claim or P0 downgrade.

Policies: discovery TTL45s (10–300 configurable); detailed provider document TTL15s (10–60 configurable); provider cache64 entries; discovery cache1 result; stale discovery fallback at most120s beyond TTL and explicitly marked. Details never use an outage fallback. Shared cache lock serializes cold requests, including different keys; identical successful concurrent requests coalesce. No polling. Default client maximum30 attempts/process including retries; at most one retry on network/5xx, none on auth/invalid/429. Smoke cap is separately persisted across runs. Account quota must be observed in response headers; process counters do not prove account-wide remaining entitlement.

Snapshot registry:128 entries, TTL7200s, UUID server IDs, fully revalidated recursively frozen state plus acquisition context/timestamps/hash. Old branches never refresh. FIFO capacity eviction returns404; expiry410 with bounded tombstones; older/pruned tombstones become404. Snapshot GET is nonmutating. Two-hour TTL/128 capacity are bounded MVP choices, not load-tested requirements. In-memory state is lost on restart and not shared across workers; use one worker. Existing POST simulations/validate also accepts snapshot references; server resolves score, players, statistics, provenance and fixed opposition. Clients supply only ID, controlled side, tactics, seed and bounded run count.

Historical bundle schema replay-bundle-v1, normalizer pitchapi-checkpoint-v1: validated Universitario/Sport Huancayo m_1zqjaw, end_of_FirstHalf, halftime2–1, 8/4shots, 11v11 after one prefix substitution. FirstHalf events/statistics/shots only; final scores, ratings, later periods and whole-response hashes are excluded. Bundle includes integrity hash, actual acquisition/preparation timestamps, source/rights references and modelling assumptions. It is ignored under data/unapproved/phase2, usage local-only/public approval pending; no actual continuation or raw response is bundled. Local loader has no provider dependency, at most eight files/100KB each; invalid files quarantine and missing inventory remains explicit. No publicly packaged real replay is claimed.

All seven requested match/snapshot REST routes are implemented alongside six original paths. See [API reference](docs/backend/api-reference.md), [Phase 2 report](docs/backend/phase2-report.md) and [benchmarks](docs/backend/phase2-benchmarks.json). Frontend, external AI, public deployment, distributed state and broader discovery remain outside this phase.


## Phase 4 owner-approved scope - 5 December 2026

Phase 4 is authorized in parallel with independent Phase 3 frontend work. All formation, assignment, player instruction and team-control changes remain manual. P0 AI: context-aware diagnosis, grounded simulation explanation and graceful deterministic fallback. P1 read-only tactical review may be deferred. Former natural-language mutation and action-confirmation workflows are superseded; configuration by natural language is P2. AI cannot mutate state, change numbers or initiate simulations. Numerical engine authority, immutable opposition and prefix-only snapshots remain mandatory. No frontend edits, public deployment, paid expenditure or Phase 5 is authorized. Provider-backed external processing remains restricted pending applicable permissions.

Read-only architecture: trusted server snapshot / retained simulation -> minimized categorized evidence -> versioned task prompt -> Groq structured selection -> strict schema and evidence/section validation -> server-rendered analysis. No LLM-to-mutation pipeline is active in MVP; earlier interpretation designs are historical and superseded. Use bounded process-local result retention and response caching, independent timeouts/concurrency and sanitized deterministic fallback. No database or new agent framework.


## Owner-approved AI provider revision - 6 December 2026

Groq replaces Gemini as the sole active AI provider. Default `openai/gpt-oss-20b`, optional `openai/gpt-oss-120b`; both use strict structured chat-completions output with local grounding validation. Server configuration is `GROQ_API_KEY` / `GROQ_MODEL`; success source is `groq`. Existing deadlines, bounded retries/budget, read-only state boundaries, fallback and external-processing restrictions remain. Earlier Gemini verification/report entries are historical. No numerical/frontend/deployment changes or new dependency.

## Owner-requested formation catalogue extension - 6 December 2026

Latest owner request authorizes adding formation support after Phase5E; this is not Phase6/deployment authorization. Added3-4-2-1 as an explicit eleven-slot template using existing roles: GK;3CB;WB/CM/CM/WB;2AM;ST. Keep original five templates and all equations/coefficients/RNG unchanged. Shapes remain finite validated inputs, not arbitrary digit strings or approximate remapping. Starting formation remains source-reported; current formation remains unknown/assumed without evidence. Coordinate rows are presentation, not tracking. Actual catalogue/implementation/adapter source hashes record the change; original-input numerical parity is verified. Existing kernel/model tags remain because old numerical behaviour and streams are unchanged; no new empirical calibration claim. See [extension report](docs/backend/formation-extension.md).
