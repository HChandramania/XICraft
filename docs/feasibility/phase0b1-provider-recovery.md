# Phase 0B.1: targeted provider recovery

Status: targeted investigation completed; overall data/public-use gate remains **BLOCKED** pending owner review. Findings use VERIFIED (direct observation), ADVERTISED (provider statement), PENDING (not established), BLOCKED (prerequisite unmet) and FAILED (observed check did not meet expectation). No Phase 0C, paid expenditure, production adapter, AI call or Apify request. Prior Phase 0B findings remain intact.

Start: 2026-12-05 05:31 UTC. Report prepared within the approximately 30-minute investigation window. Absolute submission deadline remains unknown.

## 1. Provider identity and credibility
**VERIFIED:** pitchapi.dev public documentation/OpenAPI and api.pitchapi.dev authenticated data service respond. GitHub organization pitchapi exposes Python/TypeScript SDK and MCP repositories; SDKs were not installed. The inspected [About page](https://pitchapi.dev/about) describes an independently operated, self-funded one-person service, not a league affiliate. No named legal entity, registered address, named individual or upstream supplier/permission chain was established from the inspected About/terms/OpenAPI/GitHub pages. Availability is verified only for the sampled endpoints, not uptime/SLA.

**ADVERTISED / PENDING:** the provider says competition event feeds are ingested and its own analytic pipeline derives metrics. It does not name those feeds or publish underlying licences/agreements in the inspected sources. API availability and public SDKs do not independently establish upstream-rights authority. No conclusion that it is an unauthorized scraper, or that it holds official league rights, is justified by these observations.

## 2. Published rights assessment
**VERIFIED published text:** [Terms](https://pitchapi.dev/terms), last updated 29 November 2026, permit research, publication, commercial projects, redistribution and derivatives without mandatory credit. They apply generally to API use; no Free-plan licence exception is stated. The Data section says the provider compiles/derives data but claims no ownership of third-party competition content. This is a grant of the provider's own permission, not proof that all upstream rights can be sublicensed.

The stated scope covers our public hiring demonstration, derived features and a bounded historical replay bundle at the provider-permission layer. External AI processing is not expressly named, but no field-of-use/derivative restriction appears; a minimized derived-summary use is consistent with the broad scope as an inference, not a specific upstream clearance. No raw data was sent to an external AI service. Team/player images and trademarks are not approved by inference from these data terms; none downloaded.

**PENDING:** authority for upstream data, retention/public distribution in this precise app and any third-party AI processing. [Key page](https://pitchapi.dev/get-api-key) adds a raw-proxy/resale fair-use restriction absent from the shorter Terms wording. Our app is not designed as an unrestricted competing data API, but reconcile the governing scope before public deployment. OpenAPI info.license is labelled Proprietary; that document metadata does not independently cancel the separate reuse text, nor is it an open-data licence certificate.

## 3. Account and authentication
**VERIFIED:** key initially absent. Owner was asked to register only Free, without a card, and put PITCHAPI_API_KEY in ignored .env; owner replied configured. Header-authenticated requests then succeeded. Quota headers reported 15,000/day, consistent with Free. No account/billing endpoint was queried, no checkout/subscription created and no paid action authorized. Key was never printed, put in a URL or placed in staged/eligible files. The research client sends it only to the fixed HTTPS api.pitchapi.dev host and refuses redirects.

**ADVERTISED:** Free registration needs no card, no expiry, 600 requests/minute and 60/minute for snapshots, with refusal instead of overage. Registration UI internals were not independently exercised; owner handled the account. Public get-key HTML returned 200 but exposed no server-rendered registration form. No token page/screenshot was captured.

## 4. Actual bounded API experiments
**VERIFIED:** ten GET requests, all HTTP 200, zero retries; cap exhausted. A further invocation stopped locally before network with exit 1 and the expected cap message. No future calls authorized by this report. Public documentation fetches are separate from these ten authenticated API requests.

| # | Path relative to https://api.pitchapi.dev/v1 | HTTP | Latency ms | Quota remaining |
|---|---|---|---|---|
| 1 | `/leagues` | 200 | 779 | 14999 |
| 2 | `/date/2026-12-05?status=all` | 200 | 407 | 14998 |
| 3 | `/matches/m_3h5Ibi/live` | 200 | 628 | 14997 |
| 4 | `/matches/m_1zqjaw` | 200 | 379 | 14996 |
| 5 | `/matches/m_1zqjaw/lineups` | 200 | 354 | 14995 |
| 6 | `/matches/m_1zqjaw/events` | 200 | 344 | 14994 |
| 7 | `/matches/m_1zqjaw/stats` | 200 | 338 | 14993 |
| 8 | `/matches/m_1zqjaw/shots` | 200 | 362 | 14992 |
| 9 | `/matches/m_3h5Ibi/live` | 200 | 954 | 14991 |
| 10 | `/date/2026-12-05?status=played` | 200 | 413 | 14990 |

No invalid-key, missing-data error, 429, quota-exhaustion or server-failure response was deliberately induced. Those error behaviors remain ADVERTISED/PENDING, not tested. The locally tested cap is not a provider quota-exhaustion test.

## 5. Actual schema and field availability
**VERIFIED:** response envelope $.data. Competition inventory $.data.leagues contains 77 records, all is_free=true. This verifies count/flag, not every competition's detail completeness. Downloaded OpenAPI 3.1.0 / API version 1.0.0 has SHA-256 e48946ec895bc9cfb9080f930ef37e7349fb4c89532c0485e5bd13d10695f95e. It defines 38 path templates and 45 HTTP operations (34 GET, six POST, two PATCH, three DELETE), so the advertised 44 endpoint count is not reproduced by this counting method. No write operation was called.

The Free-history wording conflicts: About/pricing/reference specify current and previous seasons; the key page also says back to 2021 in places. Treat current/previous as the conservative entitlement until account behavior confirms otherwise. Sample completed fixture season 2026 was accessible. Older-season access was not tested or purchased.

The actual live payload includes status/clock, running score, teams with IDs, confirmed starting lineups, explicit on_pitch player sets/statuses, events, stats, first-half stats, fetched_at/age_seconds/stale. Actual finished-match payloads include season/league, starting formation, both XIs/bench, event periods/substitutions, team-stat periods and period-grouped shots/xG. No xG model-training cutoff, live event source timestamp or verified current tactical formation was returned.

OpenAPI weakens some required IDs: LivePlayer.player_id and LiveTeam.id are declared properties but not required, though present in this sample. The normalizer must require them independently. Historical event rows have no stable event ID or sub-minute ordering; their array positions are not guaranteed causal ordering. Actual yellow-card spelling is yellowcard, while live schema documentation mentions yellow_card; preserve provider-specific mappings. Optional values may be omitted, null or observed zero. Example observed nulls: historical round_name and player-ref position_id; live player substitution/dismissal minutes. No missing values defaulted to zero.

## 6. Live data feasibility
**VERIFIED sample:** Tokyo Verdy vs Kyoto Sanga FC, J. League, m_3h5Ibi. Two snapshots were live=true/status=started, 0-0, confirmed 4-4-2 and 3-4-2-1 starting shapes, 11 unique on-pitch player IDs each, matching confirmed starters in the no-substitution sample. Clock advanced from 1H 32' / 1,921 elapsed seconds to 33' / 1,994 seconds; provider fetched_at advanced by 73 seconds. Neither had incidents; red cards/substitutions were not positively validated in live data. Only kickoff formation is documented, so verified current formation stays unknown.

**FAILED discovery-coherence check:** same day's status=all listing returned 159 fixtures (one finished, 158 not_started), including this match as not_started. status=played returned only the completed fixture and omitted the observed live match. Therefore date-list status cannot safely identify all ongoing fixtures. This is an observed inconsistency, not proof that no match is live. A proposed bounded schedule-based candidate list followed by a selected match snapshot could work, but is not an implemented/validated replacement for FR-20 discovery. Owner/provider resolution needed; P0 unchanged.

**PENDING:** wider live coverage, independent score/event ground truth, second-half/halftime/added-time clock semantics, complete incident coverage, true source latency and unsupported-player-state cases. Do not label a 2-3 second cache age as independently verified event freshness.

## 7. Historical feasibility and cutoff
**VERIFIED technical candidate:** Universitario vs Sport Huancayo, Liga 1 season 2026, finished match m_1zqjaw, kickoff 2026-12-05 01:30 UTC. Recent completion is a valid historical technical sample, not a claim of archive entitlement. Both lineups confirmed (3-5-2 / 4-2-3-1), 11 starters and nine bench players per team. Fifteen match incidents include nine substitutions, four goal events and two yellow cards. No actual dismissal case sampled.

The FirstHalf prefix has six incidents, including one substitution with identified outgoing player and an incoming player on the confirmed bench. Ordered reconstruction produces 11v11 and halftime score 2-1. First-half shot rows reconcile to team totals 8 and 4. FirstHalf stats and shot-level xG exist, unlike a full-match-only feed. All-period and SecondHalf statistics are excluded, never scaled down to infer halftime. First-half added-time goal at 45+1 is retained by period, not a minute<=45 filter.

**VERIFIED local leakage check:** changing final summary scores/status, all SecondHalf incidents, All/SecondHalf stats and SecondHalf shots leaves checkpoint content/hash identical. Derived-event content hashes are explicitly local references, not invented source event IDs. The validator rejects ambiguous duplicate or same-minute player-change ordering; broader reconstruction remains unsupported until ordering guarantees are known. Exact first-half duration/half-end signal is absent, so no exact exposure seconds asserted. Goal beneficiaries/own-goal flags require validation before general fixture support; this sample has no own goal/red card.

**PENDING:** propose m_1zqjaw only as a new technical/reuse candidate for owner approval after upstream scope is resolved. Germany-Japan, StatsBomb 3857284, remains the existing technical candidate with its prior rights restriction unchanged. No fixture or provider silently replaced; no public replay bundle committed.

## 8. Measured latency, quota and freshness
**VERIFIED:** ten sequential requests: minimum 338ms, median 393ms, maximum 954ms from this local environment, 261,025 total response bytes. All meet proposed warm latency targets in this tiny sample; no SLA, cold-start or broad benchmark claim. Headers decreased X-Quota-Remaining from 14999 to 14990, X-Quota-Limit=15000, with X-Quota-Reset values recorded as returned (units not proven by the schema). Date/list endpoints advertise cache headers; live uses no-store to clients while its server cache ages are reported.

Provider fetched_at/age_seconds/stale were present: first snapshot 2026-12-05T05:35:28Z / age 3 / stale=false; second 05:36:41Z / age 2 / stale=false. These date provider snapshots; no separate upstream event-feed update timestamp or independent observation was established. No repeated polling, load test, SSE, WebSocket, webhook, SDK retry or bulk-export feature used. No new spend authorized; only published free quota used, no billing proof beyond that scope.

## 9. MatchState compatibility: actual paths
Paths below refer to acquired responses, not invented examples. R3/R9 are live snapshots; R4 summary, R5 lineups, R6 events, R7 stats, R8 shots, R2 date inventory. All are isolated local research files.

| Unified field | Actual PitchAPI path / type | Transform, validation and missing policy |
|---|---|---|
| provider/match ID | R3 $.data.match_id string; R4 $.data.id string | namespace provider=pitchapi; require cross-response equality |
| competition | R2 $.data.matches[].league.id/name; R4 $.data.league.id/name | Live snapshot lacks league: join only by verified match ID |
| teams | R3 $.data.home_team/away_team.id/name strings | Require two distinct stable IDs; never join by name |
| score | R3 $.data.score_home/score_away ints | Observed running score; historical score derived only from prefix goals |
| phase/clock | R3 $.data.status; $.data.clock.period/minute/added/elapsed_seconds/display | Keep source values/granularity; reject unknown phases. Only 1H sampled |
| starting formations | R3 $.data.lineups.home/away.formation; R5 $.data.home/away.formation | Reported kickoff shapes; verified_current_formations=null |
| confirmed XIs | R3 $.data.lineups.home/away.confirmed/starters[]; R5 $.data.home/away.confirmed/starters[] | Require true, 11 unique stable IDs, compatible roles; do not accept predictions |
| current players | R3 $.data.on_pitch.home/away[].player_id/status | Observed source reconstruction; reconcile when incident coverage permits; reject non-11v11 |
| player status/roles | R3 on_pitch[].position_id/subbed_on_minute/subbed_off_minute/red_card_minute; R5 starters[].pitch_x/pitch_y/position_id | Starter slot vs bench category semantics differ; nominal positions not verified current tracking |
| substitution/dismissal state | R3 $.data.events[].type/player_out/player_in (empty sample); R6 $.data.events[].event_type/player.id/sub_in_player.id/period/minute/minute_added | Historical sub observed; positive live/dismissal details unverified. No stable event IDs; reject ambiguous order |
| checkpoint stats | R3 $.data.stats[] / stats_halves.first[]; R7 $.data.periods[period=FirstHalf].groups[].items[] | Numeric strings + format_type; duplicates across groups must agree, not be summed twice; missing !=0 |
| xG/shots | R8 $.data.periods[period=FirstHalf].shots[].expected_goals/team_id/id | Validate [0,1], coverage and IDs scoped to match; model provenance unknown |
| freshness | R3 $.data.fetched_at/age_seconds/stale | Provider-cache observations only; independent source_updated_at unknown |
| retrieval/provenance | local ledger started/finished UTC, hashes, paths, schema version | Per-field source refs/categories; raw/full-source hash outside semantic checkpoint/AI view |
| snapshot ID/assumptions | internal, not provider fields | Recursively immutable production contract remains proposed; no production adapter here |

Necessary draft clarification: distinguish source-current on_pitch from locally reconstructed on_pitch; record clock granularity, incident-order quality, duplicate stat keys and kickoff/current formation separately. No production schema/architecture changed. Historical prefix projection is a research artifact, not a fully validated implementation of every MatchState field.

## 10. Public deployment restrictions and secondary candidates
**BLOCKED release gate:** upstream authority remains unestablished despite permissive provider terms; report/provider clarification and owner decision required. No source crests/photos, direct raw proxy, unrestricted raw download, paid archive or third-party raw-data transfer approved. Limited derived-summary AI is a proposed use within the provider's general grant; upstream permissions and processor scope remain PENDING. Source-derived features do not become invented observed facts.

Contingency-only brief review, because PitchAPI is not yet fully suitable for approval:
- [SportAPI](https://sportapi.ai/) / [terms](https://sportapi.ai/terms): ADVERTISED Free 1,000/day and 7,000/month; operator identified in terms as Semalt LLC. Section 4 permits own apps/analysis but restricts competing raw feeds; section 6 uses public sources without an established upstream chain. Home page says lineup/cards/player details arrive after the match and xG is absent. That advertised timing is unsuitable for our individual-player live P0 unless a test establishes a supported pre/during-match alternative. No account/API calls made.
- [football-data.org](https://www.football-data.org/) / [pricing](https://www.football-data.org/pricing): VERIFIED published plan text says free scores/schedules delayed, 12 competitions, 10 calls/minute; lineups/substitutions appear in a paid deeper-data package. ADVERTISED free capabilities are insufficient for the live-first player editor; no paid option authorized, no account/API test or new legal clearance claimed. Do not treat delayed scores as live.

## 11. Independent synthetic Phase 0C readiness
**VERIFIED design readiness; implementation PENDING / not authorized.** The preliminary MatchState is sufficient to describe a completely synthetic scenario after explicit Phase 0C approval. Required inputs: synthetic match/competition IDs; two fictional teams; 22 unique fictional players with one goalkeeper each and declared role eligibility; supported clock/period and fixed horizon; score; valid starting/default plans; immutable opposition policy; verified-in-fixture player sets; statistics with units/coverage; per-field synthetic provenance; assumptions; schema/config/model version; deterministic seed/run count and semantic content hash.

Prepare (in 0C, not here) a clean no-change 11v11 fixture, contrasting fixed opponent styles, zero/sparse/missing-shot evidence, permitted tactical alternatives, and intentionally invalid player/count/role states. Existing synthetic reconstruction tests are useful but are not a full simulation fixture. The old Q0 illustrative JSON is deliberately incomplete and must not be reused as an eligible scenario.

Missing statistical priors/player strengths/role coefficients, fatigue and precise remaining-time policy must not be fabricated as observed data. Proposed neutral assumptions: equal team strength absent evidence; explicitly assumed team/role priors; no invented player ratings; fixed opponent; declared regulation/stoppage horizon; no adaptive manager or unmodeled event effects. Numeric values/bounds must be selected, labelled and tested only in authorized 0C. Both providers must feed the same numerical interface; synthetic engine tests cannot by themselves satisfy the public live/replay data gate or validate calibration. No simulation experiment implemented in 0B.1.

## 12. Validation, artifacts and dependencies
**VERIFIED:** existing `python -B -m unittest discover -s tests/feasibility -v`: 22 PASS, zero skips, 1.120s; existing test files unchanged. `python -B scripts/feasibility/validate_pitchapi.py`: PASS for actual live 11v11 identity/clock consistency, historical bench/substitution/score/shot reconciliation and suffix-invariant checkpoint. Research normalizer version pitchapi-research-0b1-1; semantic checkpoint hash 176117593a2a278405b8ab7a69b6482cb32bd62d684fe2c89f28c81263ff90e4.

New scripts are standard-library-only and isolated, not production scaffolding. No dependencies installed. `inspect_pitchapi.py` reserves each attempt in an ignored ledger before HTTP, accepts only documented allowlisted GETs, has a 20s timeout, no retries, fixed host and redirect refusal. Local cap-refusal invocation exited 1 as expected with no eleventh request. Diagnostics during documentation inspection: one Windows output-encoding error and one transient inline Python syntax error were corrected locally; neither made API calls or counts as a provider failure.

New files: this report; scripts/feasibility/inspect_pitchapi.py; scripts/feasibility/validate_pitchapi.py. Updated rights/provider comparison, README/TRD/PROGRESS and placeholder-only .env.example. Raw responses, field inventory, documentation hashes, request ledger and checkpoint stay ignored in data/raw/phase0b1. Existing source bytes/scripts/tests preserved. No provider content or API key passed to an LLM API.

## 13. Git status
**VERIFIED by final check:** eight-file foundation staging preserved; no add/commit/push/remote action. Initial index fingerprint d1d13a397d57986e277604dcd29e657b18b5e3543eb1be47862197d79bd56573. Final index fingerprint matches exactly. All 22 eligible files pass AST/document/link/secret/ignore checks; git diff --check and cached check exit 0. Details recorded in PROGRESS. .env.example's new placeholder is a working-tree change only; original staged baseline remains intact. No actual key/raw response staged.

## 14. Remaining blockers and superseded conclusions
**PENDING/BLOCKED:** upstream provenance/authority and deploy/AI scope, discovery status inconsistency, missing stable incident order/IDs, positive dismissal cases, additional clock phases, independent freshness and broader fixture/competition coverage. No permission or accuracy guaranteed by ten successful responses.

Superseded only for this new candidate: Phase 0B had no observed live provider or alternative historical source; 0B.1 now has PitchAPI live/historical observations. Apify remains technically untested/permission-blocked, StatsBomb public scope remains pending, prior alternatives' restrictions remain, and the overall Phase 0B gate has not passed. No P0 change, provider selection or release-fixture approval made.

## 15. Recommended next action
Review this report and decide whether to pursue PitchAPI as the preferred technical candidate. Request provider clarification of upstream feed rights/authority, precise permitted public replay/derived-summary use and why date discovery omits an observed live match; no message has been sent. Any further API requests exceed this experiment and need a new bounded authorization. Retain StatsBomb Germany-Japan until a replacement is approved.

A synthetic-only Phase 0C experiment is technically preparable but requires explicit owner authorization, and would not clear the public data gate. Stop after 0B.1; no autonomous advancement.

## Source and artifact audit
Official pages inspected: [home](https://pitchapi.dev/), [about](https://pitchapi.dev/about), [terms](https://pitchapi.dev/terms), [free tier](https://pitchapi.dev/free-football-api), [reference](https://pitchapi.dev/docs), [live](https://pitchapi.dev/docs/live), [lineups](https://pitchapi.dev/docs/lineups), [leagues](https://pitchapi.dev/leagues), [OpenAPI](https://pitchapi.dev/openapi.json), [pricing](https://pitchapi.dev/pricing), [registration](https://pitchapi.dev/get-api-key), [GitHub](https://github.com/pitchapi). Web-tool opens failed for some standalone guessed authentication/limits URLs; canonical overview anchors document them. Free-tier web-tool open failed, but direct official page GET succeeded; no access-control bypass used.

Documentation GET observations: OpenAPI 200/659ms; registration page 200/1002ms; terms 200/1029ms; free-tier page 200/788ms. These are documentation latency, not API runtime evidence. Terms SHA-256 63b4de7bd1fe458a2c3c5c6451d06beb944f7aeb115340735a585faf4b6d7e8b; acquisition timestamps/manifests are local. Authenticated request window 05:34:59-05:37:15 UTC, 2026-12-05.

| Request | Response SHA-256 |
|---|---|
| 1 | `4bffd28ea7d0af840fd06b16b0f7f9b1f4ab30c5e488ba88302da1164bd3e55f` |
| 2 | `952ba5b429ae26f449db1464c50744bce08e246703e2d5531b875a69e03eb510` |
| 3 | `a3585c468ce7f40b10aa2d4b5434a2fb656e93f919e8d27ab25d109075fa4e79` |
| 4 | `7f468383f8acc3cfd0cb3dea902124ea9c6be5414fdf1f70b3728350f36521da` |
| 5 | `8c7b5550b95b5f1e038e369959cf793c95effb9ac02c4f633d768299a6bdad23` |
| 6 | `3ef17ea5f317bdef1c9edea8f71f01b5a9815ecffcf0ec0103b9eece019a8959` |
| 7 | `2217a6ab52c1a7089662a844d660381d7162168176b1fa3098ba1bce29a69a25` |
| 8 | `3ec6261678bc1b10ebbe08887d295bad122d881e312a76c6c21dfb5376871ebd` |
| 9 | `2c0bb97cb869768e3c8beaeee0660339029d91d1339c2b2e314d80c6b6af9c26` |
| 10 | `caf5ebd4e685e5f0d4f754702411f6d0a0cf7c880db5e4e0745f2d383f456a98` |

Completed UTC: 2026-12-05T05:47:02.739197+00:00. Approximately 15 minutes from the recorded phase start, within the requested investigation time box. Stop for owner review; Phase 0C unstarted.
