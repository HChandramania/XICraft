# Historical fixture feasibility

Research inspection: 2026-12-05 UTC. Source: StatsBomb Open Data, pinned revision `4b73468fc5b0f1950f9f66fada70ad3a4f9327cb` (git ls-remote HEAD). The historical source URL requested by the owner redirects from statsbomb/open-data to hudl/open-data. Data retained only under ignored data/raw/phase0b for local research. No raw event, lineup or replay bundle is staged.

**Technical primary recommendation:** Germany?Japan, 2022-11-23, match 3857284. **Optional backup:** Argentina?Saudi Arabia, 2022-11-22, match 3857300. Neither is approved for public deployment. A third candidate, Spain?Germany (3857263, 2022-11-27), provides a level-score comparison without a halftime deficit.

IDs and identities were read from actual competition and match inventories, not invented. Inventory: 80 competition-season records overall; World Cup competition 43, season 106, 64 match records. Choose either team. Fan motivation is a design interpretation: Japan's halftime deficit and few recorded attacking attempts invite exploring attack/defence trade-offs; this is not fan research or an assertion of the true tactical cause.

| Match | Halftime score (home-away) | Starting formations (reported) | Prefix events | On pitch | Prefix substitutions / dismissals / tactical shifts | Local checks |
|---|---|---|---|---|---|---|
| 3857300 Argentina / Saudi Arabia | 1-0 | 442 / 4141 | 1687 | 11 / 11 | 1 / 0 / 1 | Identity, cutoff and suffix mutation PASS |
| 3857284 Germany / Japan | 1-0 | 4231 / 4231 | 1970 | 11 / 11 | 0 / 0 / 0 | Identity, cutoff and suffix mutation PASS |
| 3857263 Spain / Germany | 0-0 | 433 / 4231 | 1941 | 11 / 11 | 0 / 0 / 0 | Identity, cutoff and suffix mutation PASS |

The primary has 14 vs 1 first-half shots, all with source xG values, and 494 vs 114 pass events. These are locally computed research aggregates, not calibrated tactical coefficients. No final result was used to calculate them. Starting positions support a nominal pitch, not continuous tracking or verified current positions. The backup exercises an actual prefix substitution and tactical shift; no actual prefix red-card case was validated.

## Actual field availability and omissions
Starting XI and formation: events[type.name=Starting XI].tactics.lineup / formation. Player IDs/names and nominal position appear in that event. Lineup files contain player_id/player_name, cards and positions with from/to/from_period/to_period/end_reason; these latter full-match fields can encode future play and are excluded from checkpoint feature construction. The roster is used only as a separate identity cross-check after projection, not to infer halftime players.

Substitution: event.player.id is outgoing; event.substitution.replacement.id is incoming. Dismissals require foul_committed.card or bad_behaviour.card and eligibility semantics. Source index supplies ordering; event IDs supply deduplication. Tactical Shift supplies a reported shape at its event time, not proof of unchanged physical formation at halftime.

Shot count and xG sum come only from prefix Shot events and shot.statsbomb_xg. Zero shots in the backup's away prefix is an observed zero, not missing data. Primary xG coverage is complete for observed prefix shots; external xG training/model cutoff remains unknown. Prefix Pass events support count/completion aggregates. Possession IDs support counts of observed possession sequences, not possession-time percentages. Do not invent continuous possession, player attributes, fatigue, pressing intent or verified prior strength. No earlier-fixture priors fitted in 0B. Shots-on-target computation is deferred until its source-outcome definitions are explicitly implemented/validated; no such numerical result claimed.

## Cutoff and leakage evidence
Include all events with period=1 through the final period-one Half End index, including added time. Two Half End records appear per fixture; use the latest source index after verifying it is the prefix terminus. Cutoff clocks are period-relative: Germany/Japan 00:51:01.052; Argentina/Saudi Arabia 00:51:23.141; Spain/Germany 00:47:20.314. Do not use minute<=45, which would lose added time. Period two resets its displayed minute; do not derive remaining regulation simply as 90 minus first-half added-time clock. Horizon/exposure semantics remain Phase 0C work.

Projection allowlists identity/kickoff, period-one event evidence, starting tactics, prefix player changes, score and statistics. Full-match score/status/update metadata, related-event links and lineup position intervals are not simulation features. Score is reconstructed from prefix goals; own-goal mirror handling has a synthetic test. Historical full-match metadata is never used to initialize the checkpoint score.

Each actual fixture passed destructive suffix mutation (all period>1 records replaced), poisoned final scores/status/last_updated and future-related-event-ID tests without changing checkpoint content/hash. Continuation is serialized to a separate ignored reveal file; checkpoint computation never reads it. Full source hashes live in the acquisition manifest, outside the checkpoint hash and future AI view, so suffix mutations cannot leak through a raw-file hash. No numerical simulation or AI payload integration was tested; neither exists. Snapshot immutability in this phase is demonstrated for the frozen reconstructed player record; the research JSON view is a projection prototype, not a production immutable store.

## Source references and hashes
- [Official repository](https://github.com/hudl/open-data), [pinned matches](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/data/matches/43/106.json).
- [Event specification v4.0.0](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/doc/Open%20Data%20Events%20v4.0.0.pdf), [Lineups v2.0.0](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/doc/Open%20Data%20Lineups%20v2.0.0.pdf), [Matches v3.0.0](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/doc/Open%20Data%20Matches%20v3.0.0.pdf). Downloaded PDFs were text-extracted locally. Current lineup files contain additional interval fields beyond the older lineup specification; actual file inspection, not spec assumptions, identified the leakage hazard.

| Local acquisition artifact | SHA-256 |
|---|---|
| competitions.json | `e6cd42f5d8956d6aa30fb917ce8d4c3b3df1879a93f02f8feba820930a6971fa` |
| 106.json | `b9d7516dc9919a825f04c204ca85487958c8a2431e84140a48e944934661efc7` |
| 3857300-events.json | `76fa92d3cc2d235a47eed0a7a722332a7c3ec5d3386a8785102eeec69db80ee8` |
| 3857300-lineups.json | `70ceff291a4b74e8a33d8eb05dc1d4c03ba69f2576a57b43992abdeea2264616` |
| 3857284-events.json | `669bc6550cbe4dfb70305b04b2b8eacb0de676e576c69e4be209826bb425f0c6` |
| 3857284-lineups.json | `7d30c3a28f49c9abad53f980fa14113572d6dbe938d157b63a71724f1a0ec2aa` |
| 3857263-events.json | `16617ba95154db870ba833156348acfafa037730391ec0f8fe3f2635eba135ad` |
| 3857263-lineups.json | `fbe5d4f0875e9f7c1ebe2dee3aa29f2a21af15bc00229c6d69d8465ae1175a3a` |

Acquired during 2026-12-05 UTC; aggregate validation timestamp is in ignored historical-validation.json. Normalizer `phase0b-research-1`. Hashes pin source bytes; no claim of exact historical as-of data availability or xG model-training provenance. Acquisition timestamp and historic event timestamp are distinct.

## Rights gate
StatsBomb data: source credit required; [README](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/README.md) and [agreement](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/LICENSE.pdf) require brand logo for published analysis. These local research findings are not a publicly deployed app or data bundle. Resolve logo media-pack access and public hiring-demo/replay distribution scope before publication. See [data-rights.md](data-rights.md). B08 is PARTIAL: technical checks pass; usable public replay rights remain pending.
