# XICraft — Product requirements

## Phase 5F release scope (owner approved 6 December 2026)

For this submission, supported workflows are permitted live manager mode and explicitly labelled synthetic demos; manual formation, player-role and team-tactical controls; baseline/alternative simulations and comparison; Groq read-only diagnosis/explanation with deterministic fallback. Owner explicitly deferred manual substitutions during Phase5F clarification. Real historical replay, historical reveal, actual-vs-simulated analysis, additional observed-event contracts and additional AI capabilities are deferred; implementations are preserved. This approved release scope supersedes earlier mandatory historical requirements for this submission only. The owner subsequently confirmed public PitchAPI use for this non-commercial XICraft demonstration; supported live release access is authorized through the existing configuration flags, without claiming independent legal verification. Historical/substitution deferrals and the external-AI processing boundary remain unchanged.
Status: Phase 0A revision; approved product direction, feasibility pending | 5 December 2026 | 36-hour total build budget

## 1. Overview
A match-specific AI tactical sandbox for football fans. At the current supported minute of a live match, or a validated historical replay checkpoint, users can diagnose their team's problems, change tactics and explore hypothetical remaining play against a fixed opposition policy. See IDEA.md for rationale. The baseline is a simulation of no tactical intervention, not the actual future result.

## 2. Goals and non-goals
Goals: fast match comprehension; meaningful tactical agency; understandable uncertainty; real, grounded AI assistance; coherent numerical simulation; responsive and public demo. Non-goals: fantasy squad construction, betting predictions, authentication, multiplayer, rankings, full management gameplay, adaptive opposition, continuous player movement. Live discovery and state acquisition are P0 subject to Phase 0B; replay is mandatory and independent. No arbitrary historical checkpoint beyond validated support.

## 3. Users and journey
- Invested supporter: as a fan of a struggling side, I want to test my preferred tactical changes and see the risks.
- Tactical learner: I want evidence and explanations for why a tactical mismatch matters.
- Casual supporter: I want accessible manual controls without knowing every role.

Journey: choose live or replay mode, match and either participating side → checkpoint context → AI diagnosis → manual pitch editor → validate → simulate → compare distributions and trade-offs → inspect representative replay → optional actual continuation reveal → revise/reset. Preserve the original checkpoint and no-change configuration throughout. Do not expose the historical final score in selection, metadata or AI requests.

## 4. Priorities and acceptance criteria
P0 = release blocker; P1 = add only after all P0 gates; P2 = stretch. Proposed numerical UX targets below are not measured results.

| ID | Priority | Requirement and acceptance criterion |
|---|---|---|
| FR-01 | P0 | Scenario selection: at least one verified, licensed historical match with a supported checkpoint and either participating team; selection displays teams/date/checkpoint without future result. |
| FR-02 | P0 | Context: show checkpoint score, on-pitch players, starting formation if available, event timeline and available metrics; values reconcile to verified prefix; missing values labeled unavailable. |
| FR-03 | P0 | Pitch editor: choose original and at least two additional valid formation templates (subject to Phase 0 feasibility); assign existing players uniquely to compatible slots; support reduced-player state or exclude such matches explicitly. |
| FR-04 | P0 | Team tactics: support pressing, attacking width, tempo and defensive line using bounded discrete options; every enabled control maps to a documented simulator input; no decorative sliders. |
| FR-05 | P0 | Player instructions: limited position-appropriate role changes (e.g. fullback stay back/overlap or midfielder hold/advance); validate eligibility and ensure every enabled instruction changes a relevant model feature in a test fixture. |
| FR-06 | P0 | Opposition: show fixed starting tactical profile with observed/inferred labels; it remains identical for baseline and alternative, while interactions can alter chances for both teams. |
| FR-07 | P0 | AI diagnosis: explain at least one supported issue and possible trade-off using references to available checkpoint evidence; distinguish inference from fact; do not manufacture evidence. |
| FR-08 | P2 | Natural-language tactical configuration is deferred post-MVP. Supersedes the former P0 interpretation/diff/confirmation workflow; MVP AI is advisory and cannot mutate tactics. |
| FR-09 | P0 | Compatibility: validate formation, positions and instructions deterministically; hard constraints cannot be overridden by AI. Read-only AI compatibility assessment is P1. |
| FR-10 | P0 | Simulation: start from immutable checkpoint; use numerical model to produce baseline and alternative outcome distributions, expected additional goals and shot estimates if modeled; same configuration/seed/version reproduces results. |
| FR-11 | P0 | Comparison: show win/draw/loss probabilities from controlled-team perspective, baseline vs alternative, changes in percentage points, and uncertainty/assumptions; probabilities sum to 100% subject to rounding; no promise of success. |
| FR-12 | P0 | Representative continuation: show an explicitly simulated timeline of goals/shots from a deterministic representative run; totals agree with its scoreline; do not present it as the forecast. |
| FR-13 | P0 | AI explanation: reference computed metrics and applied rule effects, explain benefit and cost, avoid causal certainty; numbers rendered from authoritative engine result, not generated text. |
| FR-14 | P0 | Historical reveal: after first simulation, explicit user action reveals actual score/available historical continuation; separate from baseline and never feed back into model or AI inputs. |
| FR-15 | P0 | Iterate/reset: preserve current plan when simulation fails; restore checkpoint defaults; changing plan marks prior result stale; no silent reruns or hidden changes. |
| FR-16 | P0 | Resilience: loading and actionable error states; AI failure leaves manual editor and simulator operational with visibly labeled rule-based fallback; successful AI flow must still be demonstrated for submission. |
| FR-17 | P0 | Methodology and provenance: accessible details of source, attribution, model version, assumptions, seed, run count and limitations. |
| FR-18 | P1 | Additional curated matches, optional tactical presets and shareable configuration URLs with strict validation. |
| FR-19 | P1 | Richer observed event visualization and comparison of selected simulated runs; no fabricated heatmaps. |
| FR-20 | P0 / 0B gate | Live discovery: on-demand request lists provider-reported ongoing fixtures with stable IDs, teams, competition and status; empty response shows a no-live-matches state and replay entry point. |
| FR-21 | P0 / 0B gate | Live selection/context: retrieve selected fixture score, status, period and elapsed time; display unavailable fields explicitly and block unsupported statuses. |
| FR-22 | P0 | Freshness: display retrieval timestamp and provider update timestamp when supplied, with unknown-age/stale indicators; refresh is manual or on demand and cannot modify an existing snapshot. Staleness thresholds require 0B evidence. |
| FR-23 | P0 / 0B gate | Lineups: acquire both starting XIs and reported starting formations where available; reconstruct current on-pitch sets from complete substitution/dismissal history or verified current lineup. Missing required players or unsupported counts block simulation with reasons. |
| FR-24 | P0 | Formation truth: label starting formation separately; show current formation as verified only with provider evidence and timestamp. Otherwise mark unavailable/inferred; never silently equate the two. |
| FR-25 | P0 | Control/intervention: select either side and freeze validated current-minute MatchState; baseline and alternative reference the same snapshot ID/hash. Refresh or later events leave its score, players, evidence and results unchanged; a new intervention creates a new snapshot. |
| FR-26 | P0 | Independent replay: with missing token, quota exhaustion, timeout, provider outage and zero live fixtures, a licensed bundled replay remains selectable and completes the same editor/simulator flow without a live-provider request. |
| FR-27 | P0 | Provider failures: distinguish unavailable, rate-limited, quota-exhausted, stale and incomplete data; preserve existing snapshots/plans, offer bounded retry and replay; never silently switch providers. |
| FR-28 | P1 | Automatic polling only after P0; manual/on-demand refresh is MVP. Promotion requires measured negligible cost and an explicit recorded scope decision. |

## 5. Interaction and visual requirements
A desktop-first match workspace with mobile-friendly stacked panels: match header and checkpoint banner; evidence/diagnosis; central pitch editor with accessible slot selection; tactical controls; primary simulate action; comparison and AI explanation. Distinguish four data categories with text labels, not color alone: observed source data, derived checkpoint metrics, modelling assumptions, simulated. Keep historical reveal behind explicit action. Provide keyboard access, visible focus, readable contrast and non-drag alternatives. Show explanations for disabled controls and unsupported role requests. Avoid excessive chart density; probabilities, trade-offs and one replay are the main result. No copyrighted team logos or photographs unless rights verified.

## 6. Non-functional requirements
| ID | Requirement / proposed acceptance target |
|---|---|
| NFR-01 | Public URL opens without account; test clean browser desktop and mobile viewport. |
| NFR-02 | Core scenario interactive within 5 seconds and simulation within 3 seconds on chosen hosted environment after warm-up; measure in Phase 0/QA; disclose cold starts. |
| NFR-03 | AI requests bounded by timeout; show failure state and fallback; do not block manual simulation. Proposed 15-second timeout. |
| NFR-04 | Typed validated API contracts, deterministic run provenance, no future leakage; automated regression tests required. |
| NFR-05 | Secrets server-only; no user personal data required; bound request size, simulation work and provider cost. |
| NFR-06 | Responsive layouts at 360px and desktop; keyboard-operable core journey, accessible labels and no horizontal overflow on main panels. |
| NFR-07 | Data permission and attribution recorded before public deployment; no source material sent to AI without compatible rights. |

## 7. Edge cases
Missing lineups/formation, incomplete events, unsupported red-card checkpoint: exclude invalid scenarios rather than manufacture players. Sparse shots or xG: use verified prior/fallback, label missing metrics and assumptions. Invalid position assignments or contradictory roles: block and explain. Extreme tactical choices: bound coefficients and expose trade-offs. Draw/lead/deficit: all valid starting scores must be handled. API unavailable/rate-limited: manual controls and local numerical result remain usable when backend is healthy. Network error: retry without discarding plan. Stale responses: ignore if request config differs from current state. Historical reveal does not alter simulation state. Extra time/shootout not supported in initial regulation-only scenario.

## 8. Success and release gates
Functional: all P0 FR/NFR criteria pass, no known leakage, no unlicensed public use, actual AI integration demonstrated, baseline and alternative both work, no-change yields exact equality under paired seeds. Model: coherent directional effects and costs across approved fixtures, validated ranges, no unsupported predictive-accuracy claim. UX: proposed informal test with 2–3 users completing first simulation in under two minutes; report actual sample and results or mark untested. Deployment: smoke test public URL and fallback; README includes limitations; final note ≤200 words and accurately names AI tools used. No unsupported success metrics.

## 9. Dream11 evaluation mapping
| Criterion | Demonstrable artifact |
|---|---|
| Problem identification | Pivotal match moment and fan-agency problem |
| Understanding fans | Fast current-minute workflow; recognizable tactical choices |
| Creativity | Live branch and historical counterfactual with fixed opposition and iterative experiment |
| AI use | Grounded diagnosis, manual tactical decisions, optional read-only compatibility assessment, result explanation |
| UI/design | Interactive pitch, clear evidence and comparison, mobile/accessibility |
| Execution | Public working demo, validation evidence, provenance and graceful fallback |

## 10. Scope control
Apify is the approved primary live-data feasibility candidate, with no Actor selected or capabilities, pricing, schemas or publication rights verified. Sportmonks and API-Football are alternatives requiring a decision, not parallel implementations.

One validated historical match is the proposed replay minimum; it does not replace live P0. A failed Phase 0B live gate requires an explicit owner decision, not silent downgrade. Additional matches and visual polish beyond essential usability cannot displace simulation feasibility, real AI flow or deployment. PRD changes require explicit approval; exact formations, role vocabulary, performance targets and source-dependent features require Phase 0 verification. The Phase 0A owner brief authorizes documentation and repository foundation only; Phase 0B awaits review and approval.


## Phase 4 owner-approved scope - 5 December 2026

Phase 4 is authorized in parallel with independent Phase 3 frontend work. All formation, assignment, player instruction and team-control changes remain manual. P0 AI: context-aware diagnosis, grounded simulation explanation and graceful deterministic fallback. P1 read-only tactical review may be deferred. Former natural-language mutation and action-confirmation workflows are superseded; configuration by natural language is P2. AI cannot mutate state, change numbers or initiate simulations. Numerical engine authority, immutable opposition and prefix-only snapshots remain mandatory. No frontend edits, public deployment, paid expenditure or Phase 5 is authorized. Provider-backed external processing remains restricted pending applicable permissions.
