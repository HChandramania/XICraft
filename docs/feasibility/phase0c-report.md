# Phase 0C final implementation report

## 1. Executive summary

Synthetic numerical feasibility PASS; owner review remains required. All stated0C acceptance criteria are met as research checks, including disclosure of dominance/sensitivity risks. This is not tactical-balance, empirical-prediction, production or data-rights approval. 56 tests pass (22 retained +34 new), zero skips. E01-E12 pass their explicit internal assertions. A1980-case search finds systematic3-5-2 preference; coefficient changes reverse a tactical conclusion. These findings block treating current rules as validated production recommendations.

## 2. Files created and modified

Created nine standard-library modules under scripts/feasibility/simulation (contracts, fictional fixtures, baselines, rules, analytical reference, paired simulation, experiments, benchmark and package marker; nine .py files total), three test modules, this report plus methodology/rule-registry/sensitivity/roadmap documents, and two synthetic JSON result artifacts. Modified README/TRD/PROGRESS only. PRD and earlier source/test scripts unchanged. Temporary documentation/preservation helpers are ignored under tmp. No dependency, provider acquisition, app/frontend, AI call, commit or push.

## 3. Methodology and rationale

Shot-count Poisson plus Bernoulli conversion produces auditable shot/goal timelines; goal-Poisson provides a simple mathematical reference. Constant rates and independent goals deliberately limit scope. [Methodology](simulation-methodology.md) documents assumptions, pairing and boundaries.

## 4. Mathematical formulas

C shrinkage: r=(shots+45*.12)/(elapsed+45); q=(quality_sum+10*.10)/(covered_shots+10), with missing fallback and explicit caps. Alternative log-rate/logit-quality changes are bounded differences of contextual feature terms. N~Poisson(rH), goals|N~Binomial(N,q), hence goals~Poisson(rHq). Add checkpoint goals to simulated future goals. W/D/L compares final totals. Marginal SE=sqrt(p(1-p)/N); paired SE derives from within-run outcome-indicator differences. These are assumed generative equations, not learned facts.

## 5. Synthetic scenario inventory

All teams/players are invented Aster/Birch identities; schema synthetic-matchstate-0c.1. No provider-derived fixture or feature is used.

| ID | Context | Alternative |
|---|---|---|
| S01 | Balanced halftime0-0 | Unchanged |
| S02 | Halftime0-1, compact opponent | Width1 |
| S03 | Minute60, leading1-0, aggressive opponent | Line.2, mentality.3, tempo.4 |
| S04 | Halftime0-0, direct counter opponent | Pressing1, line1 |
| S05 | Minute80,0-0 | Mentality1, tempo1 |
| S06 | S01 with optional evidence absent | Mentality.7 |

## 6. Tactical configuration design

Five requested formations; six normalized controls; exactly11 role-compatible assignments; five instruction types with role validation. Immutable original and alternative plans compare against the same snapshot. Opponent policy stays fixed while concession parameters change. No-change equality is mandatory. See [registry](tactical-rule-registry.md) for slots/features and validation references.

## 7. Interaction registry

R01 pressure/buildup; R02 line/counter; R03 width/block; R04 wide-back support/exposure; R05 midfield/box/cover; R06 attack/exposure; R07 low block; R08 tempo/rushed chances/turnovers; R09 directness/line. Ledger explains each signed transformed contribution and safety correction. Every coefficient and feature weight is a hypothesis.

## 8. Baseline findings

| Elapsed / shots | A prior rate | B extrapolated rate | C shrinkage rate |
|---|---|---|---|
| 1 /1 | .12 | .5 (cap from1) | .139130 |
| 5 /0 | .12 | 0 | .108 |
| 45 /6 | .12 | .133333 | .126667 |
| 80 /10 | .12 | .125 | .1232 |

Missing statistics return explicitly labelled priors; zero observations shrink downward. All examples are synthetic. Default shrinkage is an experiment choice, not owner-approved calibrated estimation.

## 9. E01-E12 results

| Experiment | Assertion | Result |
|---|---|---|
| E01 | Exact no-change equality | PASS |
| E02 | Pressure context | PASS |
| E03 | High-line counter exposure | PASS |
| E04 | Width matchup | PASS |
| E05 | Aggression and exposure | PASS |
| E06 | Formation features | PASS |
| E07 | Remaining horizon | PASS |
| E08 | Existing goals preserved | PASS |
| E09 | Missing evidence explicit | PASS |
| E10 | Finite extreme search | PASS |
| E11 | Stable-ID team-order symmetry | PASS |
| E12 | Finite coefficient/prior sensitivity | PASS |

E10 PASS means finite bounded outputs; it does not assert absence of dominant strategies. E12 PASS means sensitivity computed, not coefficient robustness. Full cases and assertions in [JSON](results/phase0c-experiments.json) and experiment runner.

## 10. Baseline versus alternative outputs

Seed20261205;2000 paired runs; W/D/L percentages from controlled team's perspective. Full goal/shot expectations, score distributions, SEs, run0 timelines, ledger, plans and provenance hashes are retained in JSON. Fractions are hypothetical probabilities, not calibrated forecasts.

| Scenario | Baseline W/D/L % | Alternative W/D/L % | Win delta pp |
|---|---|---|---|
| S01 | 27.45/44.55/28.00 | 27.45/44.55/28.00 | +0.00 |
| S02 | 6.70/20.75/72.55 | 8.45/21.70/69.85 | +1.75 |
| S03 | 80.45/16.75/2.80 | 81.00/16.30/2.70 | +0.55 |
| S04 | 27.45/44.55/28.00 | 22.90/40.25/36.85 | -4.55 |
| S05 | 10.45/79.50/10.05 | 12.05/75.80/12.15 | +1.60 |
| S06 | 27.05/46.05/26.90 | 27.35/44.90/27.75 | +0.30 |

S04 expected remaining goals change from .57/.57 to .565458/.790094: high pressure/line increases the counter opponent's opportunity. S05 .1232/.1232 becomes .148914/.151815: attacking raises both sides' expected goals. S03 .382857/.325714 becomes .329001/.308138. Existing scores are preserved separately.

## 11. Anti-exploit evaluation

1980 analytical evaluations (330/scenario).3-5-2 ranks best both neutral and overall in all six scenarios. Aggressive4-3-3 is beneficial in four and harmful in two; no universally beneficial aggression observed. Missing weak evidence can improve a neutral-prior estimate by10.2044pp; do not allow user-controlled evidence deletion. Formation search is finite, not exhaustive. [Sensitivity report](coefficient-sensitivity.md) records cause hypotheses and ablations; no coefficient was retuned to hide findings.

## 12. Sensitivity

37 cases: five line-exposure values, five global scales,27 prior/weight combinations. High-line win delta spans+1.8955 to-4.2214pp and reverses sign. Formation ablations leave persistent bias. Before tactical production approval, run the proposed opportunity-budget experiment and broaden adversarial contexts. Numeric precision cannot establish valid football coefficients.

## 13. Reproducibility

Repeated identical inputs/seed produce identical outputs; baseline remains identical when alternative event counts change. Stable team namespaces preserve results on input-team reordering. Snapshot/config/coefficient/implementation hashes and CPython3.13.15 are embedded. Frozen inputs remain unchanged after sweeps. No-op comparison is exactly equal even at parameter caps; an audit found and corrected a provenance-only cap/no-op discrepancy, covered by a new regression test. One-run SE is explicitly unavailable.

## 14. Analytical validation

Independent goal-Poisson summation agrees with shot Monte Carlo within predeclared6-standard-error sampling tolerances in tests. Goal sampler versus shot sampler, zero-horizon, zero-rate, normalization, score/event agreement and time bounds pass. Truncation tolerance1e-13 per goal distribution. Mathematical equivalence validates the chosen stochastic model, not calibrated forecasts or causal intervention effects.

## 15. Runtime

Windows11 AMD64,16 logical CPUs, CPython3.13.15; no third-party dependencies. Full compare includes validation/rules/simulation/reference/hashes, excludes disk writes.100-run warmup; five repetitions each.

| Runs | Median seconds | Min-max seconds |
|---|---|---|
| 500 | 0.0271 | 0.0266-0.0429 |
| 2000 | 0.0940 | 0.0909-0.1024 |
| 10000 | 0.4475 | 0.4231-0.5105 |

Provisional2000-run median target<1second passes locally. Recommend2000 for an initial interactive experiment;10000 for offline checks. Worst-case marginal MC SE:2.236/1.118/.500pp at500/2000/10000. Actual hosting/concurrency latency unmeasured. Larger N does not correct model bias.

## 16. Actual commands and results

```powershell
python -B -m unittest discover -s tests/feasibility -q
python -B -m scripts.feasibility.simulation.experiments
python -B -m scripts.feasibility.simulation.benchmark
```

Observed:56 tests,3.075seconds,OK,zero skips. Experiments exit0, E01-E12 true; benchmark exit0,target_pass=true. Original local historical tests run as preserved regression only; their data never enters the new simulation. On clean checkout source-dependent original tests may explicitly skip. Final hygiene/preservation checks are recorded in PROGRESS.

## 17. Git status

Existing eight staged foundation files preserved; no add/commit/push. New research code/tests/docs/results remain untracked; README/TRD/PROGRESS have working changes over the preserved index. Prior recovery files and .env.example working changes remain. Exact final status and staged-index/preserved-file checks are recorded in PROGRESS; no generated caches or raw provider files added.

## 18. Remaining limitations

Formation bias, sign-sensitive coefficients, missing-evidence selection, constant independent rates, no fatigue/possession chains/score adaptation, broad fictional role eligibility, unsupported cards/stoppage time/extra time and no empirical validation. Dataset rights/discovery remain unresolved. No production stack/deployment finalized. Research outputs must be labelled hypothetical and uncalibrated.

## 19. Acceptance matrix

| Required criterion | Verdict / evidence |
|---|---|
| Provider-independent synthetic end-to-end | PASS six fictional fixtures |
| Reproducibility and baseline/alternative comparability | PASS stable seeded pairing and hash tests |
| Valid probabilities and existing goals | PASS normalization, E08, score tests |
| Events within horizon | PASS timeline tests, zero horizon |
| Contextual bounded tactics | PASS E02-E04 and extreme/bounds tests |
| Aggressive tradeoffs | PASS E05 and negative contextual deltas |
| Formation and instruction interpretable effects | PASS role-feature/ledger tests; bias disclosed |
| Fixed opposition | PASS immutable policy tests |
| Explicit missing evidence | PASS E09/fallback traces |
| No restricted synthetic data or LLM numerics | PASS independent authored fixtures, standard-library pipeline |
| Analytical comparison | PASS reference sampling tests |
| Runtime measured | PASS three run counts, five repeats |
| Sensitivity/dominance documented | PASS documented adverse findings; balance NOT validated |
| Existing and new tests | PASS22+34,zero skips locally |
| No assumptions represented as empirical findings | PASS hypotheses labelled throughout |
| Roadmap | PASS proposed only |

Gate: Phase0C numerical research PASS, awaiting owner review. Production tactical readiness NOT APPROVED; public provider-data gate remains BLOCKED. No autonomous advance.

## 20. Production roadmap

See [roadmap](implementation-roadmap.md): engine4-5h; provider/replay4-5h; frontend7-8h; AI4-5h; release7-9h.26-32h proposed remaining effort, subject to subtracting actual earlier work from36h. No assignment start/deadline invented. Synthetic domain/UI-contract/AI-validation work can be independent of rights after phase approval; release cannot.

## 21. Owner decisions and experiment choices

Review0C and authorize (or reject) the small formation-opportunity correction experiment before production rules. Confirm final runtime/stack/deploy target, actual remaining36h budget and deadline, provider selection and permitted payload policy. PitchAPI is provisional primary, not legally cleared. Material experiment choices made under0C authorization: standard-library CPython implementation; frozen research dataclasses; C shrinkage default; assumed priors/feature weights/coefficients/caps; five formation role templates and broad synthetic eligibility; independent Poisson/Bernoulli model; stable paired RNG; seed/run count; analytical tail tolerance and6SE test tolerance; finite catalog/ranges; provisional1second local target; no post-hoc tuning. None changes PRD/P0 or establishes production approval.

## 22. Data-rights blockers

No new provider calls or external AI processing. PitchAPI upstream acquisition/public-use authority, reliable discovery and broader coverage remain pending; provisional primary status supersedes earlier candidate priority only. StatsBomb research access does not approve public replay bundles or external AI payloads. Sofascore/Flashscore extraction restrictions remain; no bypass. Public display, storage, replay redistribution and external processing require separate verified scope, including attribution. Derived summaries do not automatically remove contractual/database restrictions. See [rights matrix](data-rights.md) and [recovery report](phase0b1-provider-recovery.md). Phase0C has stopped for owner review.
