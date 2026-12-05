# Phase 0C simulation methodology

> Current model candidate: Phase0D synthetic-shot-0d.1, awaiting owner review. The Phase0C sections below are retained historical methodology; the Phase0D section supersedes candidate rules only. See [hardening report](phase0d-model-hardening.md).

Status: experimentally verified synthetic research; no empirical calibration or production approval.

## Inputs and boundary

Frozen, typed Snapshot/Team/Plan dataclasses contain fictional identities, exactly 11 assigned eligible players per team, checkpoint score, supported period/minute, remaining horizon, optional evidence, original plans and explicit assumed priors. Five formations: 4-3-3, 4-2-3-1, 4-4-2, 3-4-3 and 3-5-2. All synthetic outfield players have broad eligibility; this is an assumption, not realistic player versatility. Unknown positions, incompatible assignments, duplicate/missing players, non-finite values, contradictory instructions and unsupported clocks are rejected. Extra time, shootouts, dismissals and stoppage time are unsupported. Zero differs from missing.

The experiment-only contract is provider independent; it is not a finalized production MatchState. No real data, provider calls, external AI or future-result fields enter this package. The opponent plan is immutable; both teams' numerical rates respond to the user's plan through symmetric rules. No adaptive manager or score-driven policy exists.

## Three baseline estimators

For elapsed minutes t, synthetic shot count n, quality sum Q and quality-covered shots m:

- A: rate r=r0; quality q=q0.
- B: r=n/t; q=Q/m when denominators are positive and evidence available.
- C: r=(n+k*r0)/(t+k); q=(Q+h*q0)/(m+h).

Missing evidence falls back explicitly to assumed priors, never zero. Default r0=.12 shots/min, q0=.10 goals/shot, k=45 pseudo-minutes, h=10 pseudo-shots. These are transparent uncalibrated assumptions. C is the provisional research default because it limits unstable early extrapolation. Rate bounds [0,.5], quality [.005,.5] are safety limits, not estimated football limits. Each fallback/cap is recorded. Horizon H=90-t; expected remaining shots=rH and goals=rHq. Existing score is added, never resimulated. Expected final goals are fractional expectations, not a predicted scoreline.

## Tactical transformation

Rule-feature terms F are evaluated for both original and alternative plans. For each team, delta_log_rate=clip(scale*sum(F_rate_alt-F_rate_original),-.5,.5); delta_logit_q=clip(scale*sum(F_q_alt-F_q_original),-.6,.6). Then r'=clip(r*exp(delta_log_rate),0,.5); q'=clip(sigmoid(logit(q)+delta_logit_q),.005,.5). The scale defaults to1. No-op paths preserve original floats exactly, including baselines already at a cap. Ledger entries record signed rule deltas, conditions, assumed status and safety corrections in their own units. See the rule registry for exact executable equations and every default coefficient.

## Selected stochastic method and alternative

For each team N_shots~Poisson(rH); each shot independently becomes a goal with Bernoulli(q). Shot time is uniform in [t,90), then sorted for display. This supports internally consistent illustrative events with one simple engine. Representative timeline is always run0, never selected for a pleasing result. Aggregate outputs include W/D/L, final-score distribution, expected/empirical goals and shots and paired deltas.

By Poisson thinning, goals~Poisson(rHq). An independent analytical reference sums independent team goal masses, starting at the existing score. Per-team tail tolerance is1e-13; omitted joint mass is at most about2e-13 and explicitly reported; W/D/L is normalized. A direct goal-Poisson sampler is a cheaper alternative when no shot timeline is needed. Agreement proves implementation consistency under these assumptions, not football realism.

## Pairing, reproducibility and uncertainty

Seed20261205, default2000 paired runs. Count streams use SHA256 namespaces(model version,seed,stable team ID,shot-count); one uniform/run/team feeds inverse Poisson CDFs for both plans. Mark streams are separately namespaced by team and restarted per run, sharing time and goal uniforms by shot index. Extra alternative shots cannot consume later baseline draws. The second team's stream is independent of the first team's event count. Correlation reduces comparison noise; it does not mean counterfactual matches truly share random events.

Record snapshot/config/coefficient/implementation hashes, model synthetic-shot-0c.1, Python version, seed, run count and RNG description. Implementation hash covers numerical package sources, excluding experiment/benchmark runners. Python random.Random MT19937 and inverse-CDF algorithm are versioned in output; reproduce within pinned CPython3.13.15. Results JSON also contains full fictional scenarios and their hashes. No dependency was added.

Marginal Monte Carlo SE=sqrt(p*(1-p)/N); paired delta SE uses sample variance of per-run alternative-minus-baseline outcome indicators divided by N, reported in percentage points. For N=1 SE is unavailable, not zero. No-change paired SE is zero. Monte Carlo SE measures sampling noise only. Coefficient sensitivity, missing evidence, structural bias and unknown calibration are separate model uncertainty.

## Limits

Independent constant-rate shots, constant quality, fixed policies and no possession chains, fatigue, substitutions, cards, score adaptation or empirical player effects. No calibrated forecasts or causal tactical conclusions. The observed formation bias and sensitivity reversal require another experiment before production rule approval. Production limits, concurrency, API schemas, numeric backend and deployment remain owner decisions.

## Phase 0D versioned production candidate (proposed)

The candidate reuses the verified shot-Poisson/Bernoulli engine, analytical goal-Poisson reference, fixed opposition, frozen regulation checkpoint and shrinkage baseline. It changes only tactical feature aggregation, introduces deterministic analytical sensitivity, and makes evidence warnings/hash binding mandatory in the candidate path. No provider schema or external AI dependency.

- Model synthetic-shot-0d.1; role-budget-0d.1; CPython3.13.15 standard library. Baseline C only: assumed .12 shots/min,.10 conversion,45 pseudo-minutes,10 pseudo-shots; per-team supplied priors remain explicitly assumed.
- Five formations and five role-validated instruction types retained. Product UI can quantize six normalized dimensions to0/.5/1 in Phase1; no new control added. Allocation table/instruction transfers and12 nominal coefficients are centralized in candidate_rules.py and documented in the registry.
- Signed aggregation/safety bounds and2000 paired runs retained;10000 for offline checks. Fixed default seed20261205 for the research/demo; explicit uint64 seeds supported. Model version participates in stable team-ID stream namespaces. Do not choose seeds after inspecting outcomes. Representative timeline stays run0.
- Regulation policy H=90-minute; no inferred stoppage time. Support two11-player sides and consistent 1H/HT/2H checkpoint semantics only. Dismissals, extra time, shootouts, substitutions after intervention, adaptive opposition, fatigue and score-state policy adaptation remain unsupported.
- Candidate comparisons and sensitivity require a trusted expected snapshot hash. Production must resolve it from server-owned snapshot storage, never accept a client-supplied replacement as authorization. A hash detects mutations relative to trusted state; it is not authentication or proof of provider completeness. Missing source observations still use explicit priors and may change outcomes; warnings/classification prevent silently interpreting this as a tactical advantage.

### Sensitivity and comparison semantics

Method one-at-a-time-plus-joint-25pct-0d.1: nominal plus each of12 coefficients at .75/1.25 times nominal and two joint scales=.75/1.25 (27 configurations). Upper coefficient values capped at the validated1 limit. These are engineering perturbations, not confidence intervals. For each outcome retain nominal analytical delta pp, tested min/max, zero crossing and sign stability (1e-9pp numerical zero tolerance). All signs equal -> directionally stable across tested assumptions; differing signs -> sensitive to tested assumptions. Missing/partial evidence -> insufficient evidence even if diagnostic signs happen to agree. A stable classification does not imply a meaningful effect size or robust football recommendation.

The analytical reference is applicable because tactical changes alter only constant shot rate and constant per-shot conversion. No full Monte Carlo rerun is needed per perturbation. This applicability is tested against the candidate Monte Carlo path. If a later engine adds dependent possession states, time-varying rates or score adaptation, this method must be revised rather than reused silently.

The local range does not include all joint corners, role-allocation uncertainty, all priors, hidden source missingness or model structure. A broader original line coefficient sweep still reverses direction. Sampled W/D/L and paired SE remain separate from analytical sensitivity; a tiny nominal effect may be smaller than Monte Carlo noise. No calibrated predictive confidence, learned tactical effect or causal claim.

### Explanation payload (design and local builder only)

explanation-0d.1 contains context (side, checkpoint score/minute/horizon), tactical diff, computed effect IDs/team/variable/contribution, separately labelled football hypotheses, expected goals and sampled probabilities, sampled delta/paired SE, nominal analytical delta, sensitivity range/classification, missing-evidence warnings and assumptions/limitations. Snapshot/config/coefficient/implementation/plan bindings reject mixed results; the candidate baseline estimator is fixed to prevent estimator mismatch. Example synthetic payloads are in phase0d-results.json under scenario_results.*.explanation.

No raw provider response, future continuation or LLM call. The later AI adapter must validate evidence IDs, semantic claims and allowed proposed edits, require user confirmation, and render engine numbers directly. This payload builder is not a completed production AI validator or API boundary. Prefer minimized derived summaries under the recorded data policy.
