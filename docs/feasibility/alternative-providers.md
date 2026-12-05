# Alternative providers and practical permission paths

Reviewed 2026-12-05 UTC after the owner's explicit follow-up authorization. Documentation review only: no accounts created, subscriptions activated, keys added, API experiments or integrations. No alternate credentials found under the inspected conventional environment names. Apify remains the original candidate; no silent provider substitution.

| Area | Sportmonks | API-Football |
|---|---|---|
| Discovery/details (documentation) | /v3/football/livescores/inplay and fixture by ID; includes participants, scores, periods, events, lineups, formations, statistics | /fixtures?live=all, fixture by ID; separate events, lineups and statistics endpoints |
| Clock and formation limitations | Periods/state require includes/type semantics; formations are described as starting structures, not verified current formations | fixture status.elapsed and status.short documented; lineup formation/startXI grid are not verified current positions |
| Incidents/player reconstruction | Documented player_id joins and event includes; actual completeness/order/dismissals untested | Goals/cards/substitutions advertised; actual incident IDs/order and complete coverage untested |
| Freshness | Updated-livescore endpoint advertised; no measured delay | Documentation suggests update intervals, expressly not guarantees under terms; no measurements |
| Free cost/coverage | Current rate-limit docs advertise 3,000 calls/entity/hour, Denmark/Scotland, no card; account scope unverified | Published $0 plan: 100 calls/day, restricted seasons; no-card registration. Direct-dashboard quota hard-stop documented; avoid RapidAPI overages |
| Public use | Official support page says product display and internal caching allowed, but binding terms Article 6.2/6.3 restrict storage/transfer/publication without consent | Terms allow creating apps/websites and prohibit reselling feed, but Service & data expressly disclaims granting publication rights and leaves required rights with user |
| Decision | PENDING VERIFICATION: request reconciliation of terms vs support claim for one-domain public hiring demo, caching/replay and derived summaries | PENDING VERIFICATION: promising free technical experiment once account and required publication/processing rights are clarified |

Sportmonks is not automatically cleared by a marketing permission statement that contradicts its terms. API-Football is not automatically cleared by a free API key. Neither has been shown technically unsuitable; neither is approved for deployment.

## Smallest next experiments, after the relevant permission/account gate
1. API-Football: direct free dashboard account supplied by owner; verify /status budget, a covered competition/season, one live discovery, then one fixture's lineup, events and statistics. Cap the entire experiment at eight calls, no polling, zero paid plans, no request beyond quota. Reserve calls for a second live observation only if available. Confirm historical availability before proposing it as a replacement for replay; full-match aggregates cannot be rewound into halftime.
2. Sportmonks: ask for written reconciliation first; use existing Free plan only, no paid trial. Budget at most five fixture-entity calls plus one type-definition lookup, with selected required includes and header authentication. Test a covered live match; documentation's sample fixture is not evidence of present live availability. No source logos/photos.

Priority recommendation: pursue API-Football's small free technical check and a narrow use-rights clarification; concurrently resolve StatsBomb's public analytic/replay scope. Sportmonks is an alternate if its terms conflict can be resolved. This is a research recommendation, not an approved provider change or implemented feature.

## Primary sources
- [Sportmonks terms](https://www.sportmonks.com/terms-of-service/), Articles 5.4/5.6 and 6.1-6.5.
- [Sportmonks integrity support](https://www.sportmonks.com/integrity-support/), FAQ on product display, raw-feed redistribution, storage and lack of official competition rights. These claims conflict with Article 6 wording; do not pick the convenient interpretation.
- [Sportmonks use-case docs](https://docs.sportmonks.com/v3/welcome/what-can-you-do-with-sportmonks-data.md) show intended live-app and analytic uses; not a new licence.
- [Inplay endpoint](https://docs.sportmonks.com/v3/endpoints-and-entities/endpoints/livescores/get-inplay-livescores.md), [lineups/formations](https://docs.sportmonks.com/v3/tutorials-and-guides/tutorials/lineups-and-formations.md), [rate limits](https://docs.sportmonks.com/v3/api/rate-limit.md). Older free-plan landing URL redirected; current docs used for limits.
- [API-Football terms](https://www.api-football.com/terms): Terms of use, Service & data, Overages, Availability and Data/Logos/images.
- [API-Football pricing](https://www.api-football.com/pricing): free limits; no paid plan selected.
- [Official getting-started guide](https://www.api-football.com/news/post/how-to-get-started-with-api-football-the-complete-beginners-guide): documented fixture/status, lineup, event and statistics features. Reference docs returned no readable web text and local HTTP 403; no bypass attempted. Guide claims remain untested.

## Phase 0B.1 recovery comparison (2026-12-05)
The earlier API-Football-first next-experiment recommendation is superseded as a research priority by new actual PitchAPI observations, not by an approved provider switch. Apify restrictions, existing alternatives' limitations and all prior evidence remain unchanged.

| Candidate | Actual / advertised recovery finding | Public-use position | Current recommendation |
|---|---|---|---|
| PitchAPI | VERIFIED 10/10 HTTP200, 77 competitions, two advancing live snapshots, confirmed 11v11 and completed-match FirstHalf events/stats/xG; 338-954ms. FAILED date-list coherence: observed live match listed not_started and absent from played filter | Provider grant permissive, upstream authority PENDING; Free-history wording conflicts | Preferred technical candidate for owner review; clarify source authority and discovery, no selection made |
| SportAPI.ai | ADVERTISED 1000/day, 7000/month, own-app use; lineups/cards/player details added after match, no xG | Terms identify Semalt LLC and permit apps/analysis; upstream public-source rights unresolved | Contingency only; live lineup timing unsuitable as advertised |
| football-data.org | VERIFIED published Free-plan text: delayed scores/schedules, 12 competitions, 10/min; lineups/subs in paid package | No new rights clearance investigated beyond requested brief review | Free offering unsuitable as advertised for live-first individual-player P0; no paid upgrade |

[PitchAPI report](phase0b1-provider-recovery.md) records actual API paths, field mapping, request cap and historical candidate. [PitchAPI terms](https://pitchapi.dev/terms), [SportAPI terms](https://sportapi.ai/terms), [football-data.org pricing](https://www.football-data.org/pricing). No secondary account/API request, subscription or production integration. All ten PitchAPI attempts consumed; future requests need a new bounded authorization.
