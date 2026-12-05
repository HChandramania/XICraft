# XICraft — Product vision and rationale

**Same match. Your tactics. A different story.**

Status: Phase 0A revision; owner-approved direction, feasibility pending | 5 December 2026 | Dream11 hiring assignment | 36-hour total build constraint

## 1. Assignment
Deliver a publicly accessible, working AI-powered artifact addressing a genuine fan problem while following a live match. Evaluation: problem identification, understanding sports fans, creativity/originality, use of AI, UI/design and execution. Submission also requires a note of at most 200 words describing the fan problem, solution and AI tools used. Live discovery and match-state acquisition are P0, subject to Phase 0B feasibility. Historical replay is a mandatory independent demonstration mode, not a claim of live integration. Assignment wording is taken from the owner brief; original organizer instructions have not been independently inspected.

## 2. Background and fan problem
A fan watches their team struggle, notices a mismatch and wonders why the manager has not changed formation, pressing or attacking approach. Commentary and statistics can describe what is happening, but usually do not let that fan test their own alternative in the same match context. The emotional moment is the opportunity: turn frustration and tactical debate into structured exploration, without promising that a fan could have guaranteed a better result.

Working problem hypotheses (not measured research findings):
- Lack of agency at pivotal moments; fans can discuss a change but cannot readily explore its consequences.
- Raw statistics do not always explain tactical causes or trade-offs.
- Counterfactual debates rarely account for uncertainty or opponent responses.
- Full management games require a commitment that distracts from watching a particular match.

## 3. Audience and jobs to be done
Primary persona: invested club supporter watching a difficult match, seeking a quick answer to “what would I change?” Secondary: tactically curious fan seeking to understand why a plan creates chances or exposes space. Tertiary: casual fan who needs guided choices and plain-language explanations rather than tactical jargon. These are design personas, not validated interview participants.

When my team is struggling, let me understand the situation, try a plausible tactical change, and explore the trade-offs during an ongoing match. The experience should fit a short second-screen interaction; aim for a first simulation in under two minutes (proposed usability target).

## 4. Brainstorming record and decisions
The owner explored XICraft-style football and cricket simulations and Captain's Call. Football was explicitly selected. The broader initial concept included creating playing XIs and tactics and replaying real matches where a favorite team lost. The original historical-first, halftime-first direction is superseded by the owner-approved Phase 0A brief. The MVP now branches from the current supported minute of a live match, with mandatory historical replay as a reliable secondary experience. Arbitrary squad creation and complete match management remain excluded. The opponent retains its formation and tactical policy, but its simulated effectiveness must change in response to the user's choices.

Rationale for football (design reasoning, not comparative research): formations, pressing, width and individual roles offer intuitive controls on a pitch; a halftime intervention is a natural bounded counterfactual; tactical changes have competing attacking and defensive consequences. Cricket would require a different ball-by-ball model, batting/bowling matchups and decision structures. It was not selected; this is not evidence that it is inherently less feasible or less engaging.

Rejected/deferred directions:
- Captain's Call and XICraft Cricket: sport/product decision closed by owner; do not reopen.
- Adaptive opposition manager: compounds strategic and modelling uncertainty; the user is responding to a known observed opposition approach. Fixed policy does not mean fixed outcomes or passive opposition.
- Arbitrary fantasy squads, drafting, auctions and full management gameplay: distract from the original match situation.
- Multiplayer, authentication, leaderboards and continuous player-motion simulation: disproportionate effort for deadline.
- Historical-only launch direction: superseded. Live acquisition is P0 subject to feasibility; replay must remain usable independently of live access.
- LLM-generated scores or unsupported forecasts: cannot support credible numerical counterfactuals.

Evidence status: the retrieved brainstorming record confirms the above broad decisions, but does not provide a complete verbatim transcript, verified fan survey, competitor audit or interview findings. Do not invent quotes, survey percentages or market validation. Recover missing evidence before treating any additional historical rationale as confirmed.

## 5. Vision and differentiation
XICraft turns match observation into an interactive tactical experiment: a real starting situation, an editable intervention, a transparent numerical model, and an AI explanation. It occupies a conceptual space between passive match trackers/analysis, hypothetical fan debate and extensive football management games. This positioning is a design hypothesis, not a verified claim of market uniqueness. The central differentiator is the short, match-specific, evidence-informed counterfactual loop.

## 6. Core experience
1. Discover and select a supported live match, or choose a curated historical checkpoint without revealing its remaining result; control either participating team.
2. Freeze an immutable snapshot at the supported intervention point. Review score, players on pitch, observed events and available checkpoint metrics; read a grounded tactical diagnosis.
3. Edit formation, team instructions and limited player roles on a pitch, using manual controls.
4. Compare a no-change simulated baseline with the alternative using identical starting evidence and model version.
5. Review outcome distribution, representative hypothetical timeline, and tactical benefits and risks. Optionally reveal actual historical continuation separately after simulation.
6. Revise the plan and explore again.

AI is a read-only tactical analyst. Fans own every tactical decision; AI improves understanding of opportunities, risks and trade-offs. XICraft is AI-assisted, not AI-controlled. Every numerical outcome comes from a reproducible simulator. Observed, derived, assumed and simulated information must be distinguished throughout. Historical continuation is an illustration, not proof that the intervention would work.

## 7. Boundaries and limitations
Event logs are not continuous tracking and do not establish causal tactical effects. Tactical profiles may be imperfect proxies. A fixed opposition omits manager adaptation. Player-level estimates may be sparse; use uncertainty and fallbacks rather than invented attributes. Simulation cannot recover the true unobserved counterfactual. The MVP may only support one carefully curated match. No claims of predictive accuracy without evaluation; no betting advice or guaranteed results. Public use of source data depends on license and attribution checks.

## 8. Longer-term direction (not MVP commitments)
Expand supported live competitions and curated replay checkpoints after permissions and feasibility gates; stronger player/role models and validated tactical interaction effects; richer comparisons and adaptive opponent policies only after credible validation. Maintain the fast companion-to-viewing experience rather than evolving by default into a management game.

## 9. Decision ledger
| ID | Status | Decision |
|---|---|---|
| D01 | Confirmed | Football, live-first current-minute intervention; mandatory independent historical replay |
| D02 | Confirmed | Fixed opponent policy with responsive outcomes |
| D03 | Confirmed | Hybrid data/rules/statistical/probabilistic model; no LLM numeric outcomes |
| D04 | Confirmed | Formation, team tactics, individual instructions; read-only AI diagnosis and explanation; compatibility review P1; former interpretation scope superseded by Phase 4 |
| D05 | Confirmed | No future leakage; hypothetical outcome labels; polished public demo |
| D06 | Proposed | One reliable showcase match minimum, more only after core gate |
| D07 | Pending | Match selection, source rights, exact controls, model coefficients, provider and deployment |
| D08 | Pending | Exact live coverage and permissions; historical replay alone does not satisfy live P0 without an approved scope decision |

PRD.md specifies acceptance criteria; TRD.md proposes implementation. AGENTS.md governs execution. Phase 0 must resolve feasibility before application implementation.

## 10. Live-first rationale and acquisition risk
A second-screen experience lets a supporter branch from what they are watching into a hypothetical tactical timeline while the real match continues independently. Later real events never update that branch. Direct live context better aligns with the assignment's ongoing-match fan problem; this is design reasoning, not fan-research evidence.

Live and historical providers normalize into one validated MatchState and share the numerical engine, tactical controls and grounded AI layer. Replay remains operational without Apify credentials, credits, availability or live fixtures. Apify is the approved first feasibility candidate because its Actor marketplace offers candidate acquisition services to investigate within the deadline; suitability is unverified. Community-maintained extraction can break with source changes, provide incomplete or stale fields, incur uncertain costs and carry unresolved underlying-source rights. No Actor is selected or approved. Sportmonks and API-Football are alternatives requiring an explicit decision, not parallel integrations.

Observed source data, derived metrics, inferred tactical attributes, explicit neutral modelling assumptions and simulated outcomes must have distinct labels and provenance. A reported starting formation is not a verified current formation. No fabricated live information, player attributes or tactical observations may fill gaps.


## Phase 4 owner-approved scope - 5 December 2026

Phase 4 is authorized in parallel with independent Phase 3 frontend work. All formation, assignment, player instruction and team-control changes remain manual. P0 AI: context-aware diagnosis, grounded simulation explanation and graceful deterministic fallback. P1 read-only tactical review may be deferred. Former natural-language mutation and action-confirmation workflows are superseded; configuration by natural language is P2. AI cannot mutate state, change numbers or initiate simulations. Numerical engine authority, immutable opposition and prefix-only snapshots remain mandatory. No frontend edits, public deployment, paid expenditure or Phase 5 is authorized. Provider-backed external processing remains restricted pending applicable permissions.
