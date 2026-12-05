# XICraft Phase 0B feasibility report

Report UTC: 2026-12-05T05:20:11.112226+00:00. Verification date: 2026-12-05. **Overall verdict: BLOCKED for approval, with substantial completed research and passing offline checks.** Phase 0C not started. Owner accepted Phase 0A in the Phase 0B brief; the acceptance itself is owner-reported, while repository checks below were independently reproduced. Total budget remains 36 hours; absolute deadline/start/remaining development hours unknown.

## 1. Executive summary
Live data was not experimentally acquired because none of the inspected Apify sources cleared extraction-permission prerequisites. Four named Actors returned documentation/pricing metadata; one named Actor was unavailable at its public metadata path. This is not proof their extraction code fails. The owner confirmed no extra permissions and authorized reviewing Sportmonks and API-Football; both were investigated without integration or account creation. Neither is cleared for public use.

StatsBomb supplied three technically workable halftime research candidates at a pinned revision. Germany?Japan is the recommended technical primary, Argentina?Saudi Arabia the optional backup. Local research and synthetic tests pass; the licence permits noncommercial analysis but does not clearly establish this public replay/bundle/AI use. No numerical simulator, app, AI integration or deployment was built. No P0 removed or downgraded.

## 2. Files created and modified
New research documents: [actor-comparison.md](actor-comparison.md), [alternative-providers.md](alternative-providers.md), [data-rights.md](data-rights.md), [matchstate-mapping.md](matchstate-mapping.md), [historical-fixture-selection.md](historical-fixture-selection.md), this report.

New isolated standard-library experiments: [inspect_sources.py](../../scripts/feasibility/inspect_sources.py), [checkpoint.py](../../scripts/feasibility/checkpoint.py), [inspect_historical.py](../../scripts/feasibility/inspect_historical.py). New tests: [test_checkpoint.py](../../tests/feasibility/test_checkpoint.py), [test_historical.py](../../tests/feasibility/test_historical.py). README/TRD/PROGRESS updated; IDEA/PRD/AGENTS unchanged. Raw responses, licence/spec PDFs, metadata summaries, acquisition manifests, checkpoint/reveal research files remain ignored under data/raw/phase0b.

## 3. Actor comparison
Requested order retained: Zen Studio, Scrape Sage, Scrapers Lat, Scapypuppy, Cliqto Media. See detailed [comparison](actor-comparison.md). Advertised capability is distinguished from observed metadata and actual sports-data output. No Actor was executed, and no actual live fixture availability was established. No odds, images or player profiles requested.

## 4. Selected Actor and rationale
**None selected for execution/deployment.** Zen Studio is the documentation front-runner: live football input, explicit optional sections, current-minute fields described and free-tier event pricing retrieved. Actor ID Ve99rZEWoDb7nbBBE, build GOxAeYHrthqz3WW2c / 0.0.25. Source permission is not satisfied, so the requested first-eligible-candidate selection rule yields no eligible Actor. No alternative owner/name substituted for the missing Scapypuppy listing.

## 5. Experiment results
| Experiment | Status | Evidence / limit |
|---|---|---|
| B01 Actor discovery and permission prerequisites | FAIL | Documentation/metadata reviewed; extraction permission prerequisite not met. Does not assert Actor code failure |
| B02 Live fixture discovery | BLOCKED | No eligible Actor run; no empty-live-results or current fixtures claim |
| B03 Detailed match retrieval | BLOCKED | No live match output; actual field inventory unavailable |
| B04 Player reconstruction | PARTIAL | 22-test suite passes; actual three historical checkpoints checked, including one substitution; no actual live or red-card prefix validated |
| B05 Cost feasibility | PARTIAL | FREE account/rates inspected; tiny transfer usage measured; no Actor charges/session costs measured |
| B06 Latency and freshness | NOT RUN | No sports-data request; source delay, runtime and end-to-end live latency unknown |
| B07 Public-use permissions | BLOCKED | Exact restrictions and alternative-source conflicts documented; no public deployment approval |
| B08 Historical fixture feasibility | PARTIAL | Three technical research candidates pass; public replay/bundle scope unresolved |
| B09 Unified MatchState compatibility | PARTIAL | Observed historical mapping plus clearly unverified live columns; no actual cross-source compatibility proof |

## 6. Actual response field inventory
Actual Apify responses were account/Actor/build metadata only: plan tier/credits/usage, pricingInfos, taggedBuilds, inputSchema and actorDefinition output descriptions. No B02/B03 match JSON field inventory can truthfully be reported. Zen's D-only fields include id, statusType/statusDescription, liveMinute/liveMinuteText, home/away scores/formations, lineupsConfirmed, statistics and incidents. Its published completed-match example has null live clocks and does not prove a current-player schema.

Actual historical fields: match_id and team/competition identities in match inventory; event id/index/period/timestamp/type/team/player/position, tactics.formation/lineup, substitution.replacement, shot.statsbomb_xg/outcome, foul_committed.card and bad_behaviour.card where applicable. Lineup file positions contain from/to/from_period/to_period and other full-match intervals, deliberately excluded from prefix features. No source-update time available as a historical as-of freshness guarantee. See field-level [mapping](matchstate-mapping.md).

## 7. Sanitized MatchState example
The mapping document includes a clearly labelled SYNTHETIC draft with observed-zero vs unknown statistics, unknown current players and explicit Q0 ineligibility. It is not invented provider evidence or a valid simulated match. Actual historical projections are local research-only, not published replay bundles. Preliminary contract includes identity, clock/period, score, formations, starting/current players, incident completeness, statistics coverage, retrieval/source times, field provenance/quality, assumptions and immutable identity/hash.

## 8. Player reconstruction findings
Frozen provider-neutral records reconstruct two confirmed XIs by ordered substitutions/dismissals. Identical duplicates are idempotent; conflicting duplicates, missing IDs, impossible substitutions, re-entry, ambiguous ordering and impossible counts reject. Events after cutoff cannot affect state. A valid on-pitch red card produces ten players and an ineligible 11v11 state; it is never restored. Starting XI, current players, substituted-out and dismissed sets are separate. Unused bench/uncertain membership needs a verified roster/completeness contract; unknown status blocks simulation.

Synthetic cases cover all requested scenarios, additional ambiguity cases, stoppage boundaries and immutability. Actual historical research covers no substitutions and one substitution, plus lineup identity reconciliation. No live completeness, duplicated real incident, bench dismissal or actual red-card prefix validated. No player attributes or current formation fabricated.

## 9. Historical fixture selection
Primary technical candidate: Germany?Japan, 2022-11-23, ID 3857284; halftime 1?0, 11v11, 1,970 period-one events, 14 vs 1 shots. Backup: Argentina?Saudi Arabia, 2022-11-22, ID 3857300; 1?0, 11v11, one prefix substitution and tactical shift. Third inspected: Spain?Germany, ID 3857263, 2022-11-27; 0?0, 11v11. No final score used to construct any checkpoint. These are recommendations from actual data, not owner-approved release fixtures. Full hashes, cutoffs and missing-field effects: [fixture report](historical-fixture-selection.md).

Source revision 4b73468fc5b0f1950f9f66fada70ad3a4f9327cb; normalizer phase0b-research-1. No prior-fitting, model coefficients or numerical outcome experiment performed. Source xG provenance cannot establish a historical model-training cutoff.

## 10. Charges and budget
Account inspection: FREE, non-paying, $5 monthly usage credits, $5 account monthly limit. Initial current.monthlyUsageUsd=0. Later limits endpoint reported .000053280778229236605; the subsequent monthly usage reconciliation reported **.00015681516379117966 USD**, all in DATA_TRANSFER_EXTERNAL_GBYTES (quantity .0007840758189558983). **Actor runs: 0/5; Actor-run charges: $0.** Metadata transfer is not cost-free. No purchase/subscription/account limit changed.

Conservative observed remaining experiment budget: **$0.24984318483620882** from .25, and free credits about $4.999843184836209 at the usage observation. Billing may lag; these are snapshots, not a promise of final settlement. No further Apify reads made after reconciliation; recheck before any future run and include ancillary costs. Token never printed, embedded in URL, stored in committed files or sent to other sources. Read-only inspector restricts credential destination to official Apify HTTPS and rejects redirects.

Zen active FREE rates: .00199/result + .00079/enriched result. **Illustrative, unmeasured** session: five summary fixtures plus one detailed fixture, no refresh = 5*.00199 + .00278 = **.01273 USD**. Ten separate uncached sessions .1273; 100 sessions 1.273. One five-fixture discovery .00995; one detail .00278. One-fixture discovery+detail would be .00477. These exclude transfer/storage and may vary with pricing/events/coverage. Shared caching could reduce calls, but no savings measured. No equivalent charge or credit comparison claimed for untested alternate APIs.

Official run API documents maxTotalChargeUsd and timeout; maxItems alone is insufficient. Proposed .05 run ceiling/maximum five runs must also fit .25 including ancillary use and remaining free balance; reserve headroom. Actor-specific minimum cap and platform-paid-by-user behavior were not execution-tested, so cost enforcement remains partial.

## 11. Latency and freshness
Actor startup, extraction, dataset download and total end-to-end live latency: **not measured**. Source-update delay: **unknown**. Build timestamps and metadata-request duration are not live runtime evidence. No completed-match documentation example used to certify freshness. Proposed 5s discovery/10s detail/15s UX mitigation/30s rejection targets remain unvalidated.

Proposed bounded cache after rights clear: one shared server cache (no infrastructure built), deduplicate identical in-flight requests, manual refresh with minimum interval and quotas, retain old immutable branches. Initial TTL/freshness numbers require measurement; no recently retrieved payload is automatically source-fresh. At >15s show progress and offer replay; repeated >30s requires a demonstrated lightweight retrieval/cache solution or explicit provider decision. Timeout without unbounded retries; quota/auth failure stops further paid calls and offers replay. Cache TTL is not a freshness guarantee.

## 12. Data rights and owner follow-up
Owner confirms no additional permissions. Published terms were evaluated for this noncommercial hiring-demo use, limited facts, derived analyses and AI summaries. Local noncommercial StatsBomb research is supported; public noncommercial analytic conclusions with credit/logo differ from raw-roster/event/bundle redistribution. No express hiring-demo exception or public replay grant established. Sofascore extraction restrictions remain; no exception inferred merely because the page shows a few factual scores. Facts, expression, contract and database rights are separate issues; this is an operational gate, not an all-jurisdiction legal ruling.

Sportmonks' product/caching support statements conflict with Article 6 wording. API-Football's app-development allowance coexists with its Service & data publication-rights disclaimer. Public use and external summaries remain pending for both. Separate permitted AI interpretation of user-authored tactics from real-source diagnosis. Small derived summaries may be enough for grounded explanations once their processing permission is established; no raw data or external AI request used here. Clause-by-clause matrix and practical alternatives: [rights](data-rights.md), [alternatives](alternative-providers.md).

## 13. Live-versus-historical mapping
All material fields, types, requiredness, exact observed historical paths, unverified Apify paths, transforms, constraints, missing policy and classification are in [matchstate-mapping.md](matchstate-mapping.md). Minimum common set is a required proposal, not a measured intersection. Optional historical xG cannot be an implicit live dependency. Q0/Q1/Q2 quality levels describe eligibility/coverage, never forecast calibration or a P0 downgrade.

## 14. Recommended architecture refinements
Keep the existing provider-independent numerical engine proposal. Add explicit source granularity and period-aware intervention clock; separate reported starting formation, last-reported tactical evidence and verified current formation. Separate semantic checkpoint hash from full raw-response acquisition hash to avoid suffix-hash leakage. Keep a field/usage permission boundary for public UI and AI payloads. Normalize complete player changes, not starting XI alone. Any alternative provider is a deliberate adapter decision after evidence, not an automatic silent fallback. No production architecture implemented.

## 15. Scope changes
None enacted. Public synthetic-only mode or private-only real-data demo would change the approved public live/replay experience and requires owner approval; neither is presented as satisfying P0. No drop of live integration, historical replay, individual controls or grounded AI. Routine choices made without separate approval: standard-library unittest, local ignored research storage, primary technical candidate recommendation, and pypdf 6.4.1 as an isolated PDF-reading tool. These are within the authorized feasibility work, not product commitments.

## 16. Actual commands and results
- `git status --short`, complete eight-file reads, baseline UTF-8/whitespace/fences and 35-unique-ID checks: PASS; Phase 0A results independently reproduced only at repository level.
- `git add -- AGENTS.md IDEA.md PRD.md TRD.md README.md PROGRESS.md .gitignore .env.example`: sandbox index-lock permission denial. Retried elevated; Git ownership check failed. Command-local safe.directory for the exact root then staged only eight files successfully; no global config/commit/push.
- `git ls-remote https://github.com/hudl/open-data.git HEAD`: sandbox TLS credential failure; elevated read-only retry succeeded with pinned revision above. GitHub commit API returned 403; no bypass attempted.
- `python -B scripts/feasibility/inspect_sources.py --all-candidates`: account and four candidate metadata/build GETs 200; Scapypuppy Actor 404/build 403. Zero Actor runs. Outputs sanitized and local only. Initial inspector output was overly verbose public metadata; reduced to status summary. No credentials exposed.
- `python -m pip install --target tmp/pdf-tools --disable-pip-version-check --no-deps pypdf==6.4.1`: installed only isolated 328kB research PDF tool; no application dependencies or manifest changes. Existing interpreter had no PDF parser/Poppler. Text extraction read the five-page agreement and official 32/2/5-page event/lineup/match specs; no rendered-PDF QA claim.
- Standard-library bounded HTTP acquisition fetched pinned inventory, three events/lineup pairs and documentation into ignored research storage. Early metadata-inspection helpers hit a UTF-8 default-decoding error and empty-position-list indexing error; explicit UTF-8 and no assumed nonempty position intervals are used in retained scripts. These diagnostic failures did not alter source data or produce a passing gate.
- `python -B scripts/feasibility/inspect_historical.py`: PASS, all three actual research checkpoints; hashes and separate reveal files written locally; each suffix/final-metadata mutation invariant.
- `python -B -m unittest discover -s tests/feasibility -v`: **22 tests PASS**, zero skips in the observed run; actual historical cases execute against ignored local files and skip explicitly if unavailable in a clean checkout. Synthetic tests need no data/network. No application/simulation/AI/public smoke tests exist or ran.
- `git diff --cached --check` and `git diff --check`: exit 0. Final AST/document/link/secret/ignore checks PASS across 19 eligible files; exactly eight baseline files staged; actual token absent from eligible files/index; credentials/raw/reveal/PDF tool ignored and .env.example eligible. These checks made no network calls; exact outcomes recorded in PROGRESS. Runtime: Python 3.13.15; Git 2.49.0.windows.1. No external AI model or simulator/data-model version exists beyond the research normalizer/source revision.

## 17. Git status and tree
Phase 0A eight-file baseline staged for a local commit, as requested; **no commit made**, no remotes/push. Phase 0B working changes and new research artifacts remain unstaged. Staged PROGRESS includes the Phase 0A acceptance entry, not the later Phase 0B report. Snapshot/preprocessing data and tools remain ignored.
```text
dream11/
  AGENTS.md IDEA.md PRD.md TRD.md README.md PROGRESS.md
  .gitignore .env.example
  docs/feasibility/
    phase0b-report.md actor-comparison.md alternative-providers.md
    data-rights.md matchstate-mapping.md historical-fixture-selection.md
  scripts/feasibility/
    inspect_sources.py checkpoint.py inspect_historical.py
  tests/feasibility/
    test_checkpoint.py test_historical.py
  data/raw/phase0b/   [ignored local research]
  tmp/pdf-tools/     [ignored isolated PDF tool]
  .env               [ignored credential file; contents not reported]
```

## 18. Blockers and risks
Source permission/terms ambiguity is the live execution/public-release blocker; alternative API credentials are also absent. No public historical replay/bundle or third-party AI transfer approval. Live essential fields, lineup coverage/clock semantics, freshness, latency and run-cap behavior remain unverified. Tiny metadata-transfer charges demonstrate why ancillary budget matters. Registration/logo requirements and future-encoding lineup intervals need care. Bench dismissals, temporary absences and incomplete incidents require explicit eligibility policies. Original deadline/start unknown; do not claim an effort runway.

## 19. Phase 0B acceptance matrix
| Criterion | Verdict |
|---|---|
| Suitable live provider validated or unresolved blocker escalated | PARTIAL: blocker escalated with alternatives; none validated |
| Essential live fields verified | BLOCKED |
| Player reconstruction supported/limitations explicit | PARTIAL: synthetic + historical evidence, live untested |
| Costs bounded | PARTIAL: no runs, observed transfer within .25; run enforcement untested |
| Latency measured | NOT RUN |
| Public-use permissions established | BLOCKED |
| Historical fixture verified and usable under intended terms | PARTIAL: technical/research valid; public scope pending |
| Actual live/historical common contract compatibility | PARTIAL |
| Missing data and assumptions explicit | PASS |
| Leakage protections documented/tested | PASS for research projection and synthetic tests; production integration pending |
| No secrets or restricted raw data tracked | PASS after final repository checks |

**Gate verdict: NOT APPROVED / BLOCKED.** Do not represent this report as a complete Phase 0B PASS.

## 20. Next steps and Phase 0C boundary
Resolve the narrow permission questions in the rights report; no provider messages sent. Recommend the API-Football direct-free, <=8-call technical experiment once its account and required rights scope are established; Sportmonks is an alternative after its terms conflict is reconciled. No paid trial/subscription or automatic provider change. Obtain StatsBomb clarification for the named hiring-demo/public replay/derived-summary use and required logo, or choose a compatible source through owner review. Preserve synthetic tests and source-independent contract work while these gates resolve.

Only after report review and explicit authorization should Phase 0C numerical feasibility begin, with data eligibility, cutoff/horizon semantics, no-change equality, deterministic bounds, both-team tactical responses, sensitivity and deployment choices. No numerical engine, AI integration or application work started here.
