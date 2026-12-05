# Production model configuration

Owner Phase 1 authorization accepts Phase 0D as an **uncalibrated exploratory model**, including the failed positive-width hypothesis. Empirical predictive validity is unestablished. No coefficient tuning or new tactical effects occurred in Phase 1.

Production identifier: `xicraft-experimental-v1`. Numerical kernel/RNG namespace: `synthetic-shot-0d.1`. Allocation: `role-budget-0d.1`. Sensitivity: `one-at-a-time-plus-joint-25pct-0d.1`.

`backend/app/config.py` selects the frozen server-owned `SimulationConfig`: seed, run count, model identity, numerical parameters, candidate coefficients, sensitivity method and regulation policy. Only seed and bounded run count are client-configurable. Numerical constants remain in their original canonical kernel modules to avoid divergent copies. Their precise values and assumption status are preserved in the [methodology](../feasibility/simulation-methodology.md), [rule registry](../feasibility/tactical-rule-registry.md) and [sensitivity findings](../feasibility/coefficient-sensitivity.md).

| Configuration | Frozen values | Canonical source |
|---|---|---|
| Neutral prior | 0.12 shots/minute; 0.10 conversion; assumed | scripts/feasibility/simulation/contracts.py: Prior |
| Shrinkage | 45 pseudo-minutes; 10 pseudo-shots | contracts.py: ModelConfig |
| Parameter limits | rate 0–0.5; quality 0.005–0.5 | contracts.py: ModelConfig; tactical_rules.py: apply |
| Aggregation | Signed sum, global scale 1; log-rate ±0.5, logit-quality ±0.6 | contracts.py: ModelConfig; tactical_rules.py: apply |
| Role budgets | Ten outfield units normalized to one; GK zero | candidate_rules.py: ROLE_ALLOCATION |
| Instruction transfers | support 0.15; forward 0.30; lateral 0.25 | candidate_rules.py |
| Width transfer | Up to 0.25 of the appropriate attacking shares | candidate_rules.py |
| Initiative | Equal 0.5 mentality / 0.5 tempo weights | candidate_rules.py |
| Tactical coefficients | 12 unchanged candidate values below | candidate_rules.py: CandidateCoefficients |
| Sensitivity | Nominal + 24 one-at-a-time + 2 joint cases, factors 0.75/1.25 | sensitivity.py |
| Sign tolerance | 1e-9 percentage points | sensitivity.py: ZERO_TOLERANCE_PP |
| Analytical tails | 1e-13 per goal distribution | poisson_reference.py |
| Clock | Remaining horizon = 90 minus minute; no stoppage time | contracts.py; config.py |
| Sampling | Paired Poisson shots/Bernoulli goals; actual run 0 timeline | monte_carlo.py |
| Defaults / work cap | Seed 20261205; 2000 runs; API maximum 10000 | backend/app/config.py |

| Coefficient | Value |
|---|---|
| structure_rate | 0.45 |
| cover_quality | 0.45 |
| initiative_rate | 0.20 |
| initiative_exposure_quality | 0.20 |
| rushed_quality | 0.10 |
| press_rate | 0.12 |
| press_escape_quality | 0.10 |
| line_rate | 0.10 |
| line_exposure_quality | 0.25 |
| block_quality | 0.10 |
| direct_rate | 0.08 |
| direct_quality | 0.08 |

Every number above is an engineering/model assumption or safety policy, not a learned football fact. Normalized catalogue pitch coordinates are display metadata and do not enter the engine. There are no formation-name bonuses, arbitrary team-strength multipliers or individual ability ratings.

Promoted kernel files are imported in place, with no edits to Phase 0C/0D source or results. The production wrapper explicitly selects `CandidateCoefficients`; the legacy research default is never selected. Exact parity tests compare the original S02 dataclass snapshot, every result field, sensitivity report, all supported formations/instructions and either controlled side with identical configuration/seed. Integer-versus-float JSON representation is preserved at the numerical boundary because canonical hash equality also matters.

Intentional application differences: stricter typed JSON contracts; synthetic-only source authority; default 2000/API maximum 10000 runs (research ceiling 100000); full-context hash alongside the original numerical hash; production model alias with unchanged RNG namespace; added running score/event type for sampled events; typed expanded explanation. S04 is an explicit fictional minute-65 fixture adaptation. These change transport, development context or resource policy, never the equations, seed streams, coefficients or sampler.

Known limits: independent constant rates/quality, fixed opposition policy, no fatigue/possession chains/score adaptation/future substitutions or cards, no stoppage/extra time, uncertain tactical coefficients, broad fictional eligibility and incomplete uncertainty coverage. Local sensitivity excludes most joint corners, prior/role-allocation perturbations and structural uncertainty. Missing evidence can shift estimates through fallback priors. Synthetic client context is intentionally editable; Phase 2 must establish trusted server-side provider snapshots before live/historical provider simulations can be enabled.
