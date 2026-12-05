# AGENTS.md — XICraft repository instructions

## Purpose
XICraft Football is a Dream11 hiring-assignment tactical sandbox: live-first supported-minute intervention with mandatory independent historical replay, user tactics, fixed opponent policy, probabilistic hypothetical continuation and grounded AI analysis. Total build budget: 36 hours. Deliver a polished public artifact and accurate submission note of at most 200 words. Do not convert it into a fantasy or full management game.

## Read before acting
- `IDEA.md`: product rationale and confirmed constraints.
- `PRD.md`: feature priorities, scope, acceptance criteria (FR/NFR IDs).
- `TRD.md`: technical design, contracts and pending feasibility choices.
- `PROGRESS.md`: current phase, approved decisions, blockers, test evidence; created in Phase 0.
- `README.md`: setup and usage once created.

Precedence: explicit latest owner-approved changes > approved PRD for scope/behavior > approved TRD for implementation > IDEA for rationale. AGENTS governs workflow and guardrails; PROGRESS records state, not implicit authority to change requirements. A conflict or unapproved draft is not permission to pick a convenient interpretation. Flag it and request a decision. Do not silently expand scope or downgrade P0.

## Phase workflow
1. Read relevant docs and inspect actual repository state. Summarize assigned phase, constraints, affected files, acceptance criteria and blockers before edits.
2. Work only on the explicitly authorized phase. The owner Phase 0A brief authorizes foundational revisions and local Git setup; stop after its report for review and approval.
3. Phase 0A: documentation/repository only. Phase 0B: authorized live/historical data and rights feasibility. Phase 0C: numerical feasibility and architecture finalization. Each requires explicit gate approval; no acquisition, provider calls, experiments, scaffolding or dependencies during 0A. Update docs only with approved decisions.
4. Subsequent phases: implement smallest coherent slice; run relevant tests plus impacted regression tests; document commands, outputs, limitations and deviations. Stop at failed gates; resolve root cause or escalate. Do not claim tests pass unless executed.
5. End every phase with implemented items, files, exact tests/results, risks, scope changes requested, remaining work and explicit gate verdict. Update PROGRESS with UTC timestamps, model/data versions, decisions and next phase. Do not autonomously advance phases.

## Engineering conventions
Prefer small typed Python domain functions and typed TypeScript UI state; use existing patterns once established. Separate preprocessing, immutable scenario domain, deterministic validation, tactical rules, simulation, API, AI adapter and presentation. Validate all external inputs and outputs. Keep model logic independent of UI and provider. Write meaningful names, concise comments explaining assumptions, narrow interfaces and explicit error states. No premature databases, queues, microservices, agent frameworks or speculative abstractions. Do not add dependencies without explaining need; pin versions, preserve lockfiles and avoid unrelated upgrades. Keep formatting/lint/type checks green.

## Non-negotiable data and simulation guardrails
- Both providers normalize into immutable MatchState and share one numerical engine. Later real events cannot alter a simulation snapshot. Record field-level provenance and freshness; never fabricate live information, player attributes or tactical observations. Starting formation is not verified current formation.
- Apify is the primary feasibility candidate, not a validated provider. No unauthorized scraping, silent provider substitution or unbounded paid consumption; approved budgets and verified rights precede calls. Historical replay must work without live credentials, credits, availability or fixtures.
- Public use, redistribution, attribution and external processing rights must be verified and recorded before use. Treat open data as licensed data, not public domain. No scraping restricted sources or publishing restricted assets.
- Pin source revisions, hashes, transformation/schema versions; retain provenance and evidence IDs. Validate data and quarantine unsupported fixtures; never fabricate missing players, xG or tactical observations.
- Use checkpoint-only events/metadata and strictly earlier prior fixtures; strip future scores, events, ratings and lineup fields that encode later play. Separate actual continuation storage and reveal handler. Mutate suffix in leakage tests. Document uncertain external model provenance.
- Opposition policy/formation immutable; both teams' simulated rates respond to user tactics. No adaptive manager. Every enabled control has a documented numerical effect or validation purpose, with a fixture test.
- All numeric outcomes originate in the engine. No LLM scoring, invented coefficients presented as learned facts, cherry-picked replay or claims of causal certainty. Label assumptions, observed facts, derived metrics and simulated outputs. Record seed, run count, RNG/version, config and source hashes. Same inputs reproduce within pinned environment; no-change equality mandatory.
- Validate probability normalization, score/event consistency, tactical direction under specified conditions, bounds, sensitivity and performance. Model uncertainty is not Monte Carlo sampling error. Do not present unvalidated results as calibrated forecasts.

## AI and security
Use server-only credentials and `.env.example` placeholders; ignore `.env`, keys and restricted data. Treat user text and source data as untrusted. Structured schemas plus semantic checks; reject unknown evidence IDs, unsupported patches, ungrounded numbers and future-result statements. All MVP tactical changes are manual. AI services must never modify tactical state, match snapshots, opposition policies, numerical results or coefficients; no executable patches, tool calls or automatic simulation. Natural-language configuration is deferred P2. Use actual model result fields for numerical UI; do not permit AI to change coefficients or execute arbitrary commands. Timeouts, bounded retries, input/concurrency/run limits and labeled deterministic fallback. Do not send unauthorized source content to external providers. Log only needed diagnostic metadata; no secrets or unnecessary personal data. Use HTTPS and explicit CORS where needed. Never disable validation to pass a demo.

## Testing and git hygiene
Unit-test rules and simulation; test data provenance/leakage, API contracts, AI failure/semantic validation, frontend state and end-to-end public flow. Include real-provider smoke only when authorized and secrets configured. Report skipped tests and reasons. Preserve user changes; inspect git diff/status before editing; no destructive reset, force push or unrelated refactor. Do not commit generated caches, raw restricted files, keys or large artifacts. Commit only when asked or phase workflow explicitly authorizes it; use focused messages. Update docs alongside approved behavior changes, not after the fact.

## Definition of done
A task is done only when its acceptance criteria are met, code/docs consistent, relevant tests actually executed and reported, no known unresolved critical failure, no license/security/leakage violation, and PROGRESS updated. Final release additionally requires public URL smoke, mobile/keyboard journey, genuine grounded AI success, reliable fallback, provenance/limitations and ≤200-word submission note. If blocked, state what failed, evidence, impact, smallest safe alternative and decision required; prioritize credible core over feature count. Do not claim unverified completion or proceed around a failed gate.


## Phase 4 owner-approved scope - 5 December 2026

Phase 4 is authorized in parallel with independent Phase 3 frontend work. All formation, assignment, player instruction and team-control changes remain manual. P0 AI: context-aware diagnosis, grounded simulation explanation and graceful deterministic fallback. P1 read-only tactical review may be deferred. Former natural-language mutation and action-confirmation workflows are superseded; configuration by natural language is P2. AI cannot mutate state, change numbers or initiate simulations. Numerical engine authority, immutable opposition and prefix-only snapshots remain mandatory. No frontend edits, public deployment, paid expenditure or Phase 5 is authorized. Provider-backed external processing remains restricted pending applicable permissions.
