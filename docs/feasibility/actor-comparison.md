# Phase 0B Actor comparison

Verified 2026-12-05 UTC. O = observed metadata; D = creator documentation claim; U = unverified actual behavior. No Actor runs or live sports-data requests were made. Evaluation followed the requested order; no candidate cleared permission prerequisites, so none was selected for execution. Metadata GETs are not extraction experiments.

| Order / candidate | Live / match / league (D) | Clock/status (D) | Formations/players/incidents/stats (D) | Timestamp (D) | FREE pricing metadata (O; USD) | Decision |
|---|---|---|---|---|---|---|
| 1 [zen-studio/sofascore-scraper](https://apify.com/zen-studio/sofascore-scraper) | live=true; matchIds; tournamentIds plus tournamentMatches (no verified live league filter) | liveMinute/liveMinuteText; statusType/statusDescription | matchSections lineups/incidents/statistics; starting vs current formation not established | No reliable source-update field verified | result .00199 + details .00079 per enriched row | Documentation front-runner; execution/public use blocked by source rights |
| 2 [scrapesage/sofascore-scraper](https://apify.com/scrapesage/sofascore-scraper) | live/event/tournament modes | currentMinute, statusType | Optional lineups/statistics/incidents; current on-pitch completeness U | No verified source update | .002 per match | Same source-rights blocker; not executed |
| 3 [scrapers_lat/sofascore-scraper](https://apify.com/scrapers_lat/sofascore-scraper) | live-matches/match-detail/tournament-events schema modes | minute/status | withDetails; nullable lineups/statistics/incidents | observedAt advertised; collection time is not source time | .008 result + .009231 detail | Same rights blocker; not executed |
| 4 [scapypuppy/football-soccer-scraper](https://apify.com/scapypuppy/football-soccer-scraper) | Cached listing advertises football feeds; current availability U | U | U | U | U | Named public metadata endpoint returned 404; web direct open failed. Cached marketing is not current access evidence; no replacement owner guessed |
| 5 [cliqtomedia/sports-scores-scraper](https://apify.com/cliqtomedia/sports-scores-scraper) | live/match/tournament; SofaScore or Flashscore | normalized status advertised; clock completeness U | Optional lineups/incidents/statistics | Source freshness U | .00175 saved row + .002 per started MB of list data + .0007 details; empty lookup .00175; minimum cap .01 | Both underlying sources have restrictive terms; not executed |

Prices are applicable active FREE-tier metadata at inspection, not advertised discounted headers or measured charges. Scrapers_lat includes a future price entry starting 2026-12-13; excluded from current estimate. Actor 5 also advertises other billable events; heatmaps (.004/event) and all unrelated features must remain disabled. Old pricing entries are not used.

## Metadata and schema evidence
Official API GET `/v2/acts/{owner}~{name}` and `/builds/default` returned 200 for candidates 1/2/3/5. Candidate 4 Actor metadata returned 404 and its default-build endpoint returned 403; no access workaround attempted. Pin before any future run:

| Candidate | Observed Actor ID | Default build ID | Build number |
|---|---|---|---|
| Zen | Ve99rZEWoDb7nbBBE | GOxAeYHrthqz3WW2c | 0.0.25 |
| Scrape Sage | LFnS2WDYEtrwq7HbC | m4aKPPw9EjoUhe8Sz | 0.1.12 |
| Scrapers Lat | nDJWjucSy8xGV3bPj | MYTpCbEzeoIcHFsWR | 0.1.20 |
| Cliqto Media | NQ2TSWW6b1ccv2AbM | a86jsX19EzMb6dqoc | 0.1.25 |

Zen input schema was retrieved, not guessed: `sports:array`, `live:boolean`, `maxItems:integer>=1`, `matchIds:array`, `matchSections:array`. Its enum includes statistics, lineups and incidents. Output fields have descriptions but many lack declared types. README output example is completed-match documentation, not a live observation; its liveMinute fields are null and it does not prove a nested current-player schema.

Documentation-only discovery input, NOT SUBMITTED:
```json
{"sports":["football"],"live":true,"maxItems":5,"matchSections":[]}
```
Conditional detail request: one verified returned match ID; matchSections restricted to statistics/lineups/incidents. No invented fixture ID, odds, player profiles, images, bulk data or default enrichment. A detailed run must not use omitted matchSections because the documented defaults include unnecessary sections.

## Preconditions and expenditure controls
[Official Run Actor API](https://docs.apify.com/api/v2/actors-runs-post) documents maxTotalChargeUsd for all pricing models, runtime timeout, build pin and restartOnError=false. maxItems alone is explicitly insufficient outside pay-per-result. [Store billing documentation](https://docs.apify.com/actors/store) warns of separately charged resources and post-run storage reads. No run-level enforcement was empirically tested; candidate-specific minimum cap/platform payer flags must be resolved before execution.

If rights clear, proposed run options: maxTotalChargeUsd=.05, timeout=30 seconds, pinned build, restartOnError=false, at most five runs, total experiment including ancillary costs <=.25 and <=available free credits. Reserve ancillary cost headroom rather than spend all .25 on run caps. No auto purchase, subscription, standby run or schedule. Actor/account ceilings must be rechecked immediately before execution.

## Permission conclusion
Zen's Data use section assigns responsibility for source terms to the user. Other SofaScore Actors similarly disclaim affiliation/authorization. [Sofascore terms](https://www.sofascore.com/de/terms-and-conditions), sections 2.2/2.8/2.9, restrict commercial use, extraction/reuse and scraping without consent or applicable legal permission. [Flashscore terms](https://www.flashscore.com/terms-of-use/), section 2, impose similar restrictions. No applicable consent or exception is established. These findings fail the requested extraction prerequisite; low prices do not cure it. No technical provider failure is inferred from unrun Actors.

Account usage reconciliation observed $0.00015681516379117966 in external data-transfer charges, zero Actor runs. Metadata access is not assumed cost-free. Deduct this conservatively from the .25 experiment ceiling and reconcile delayed billing before another call. No more Apify GETs were made after that reconciliation.
