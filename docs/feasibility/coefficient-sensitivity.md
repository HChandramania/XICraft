# Phase 0C sensitivity and anti-exploit findings

> Current model candidate: Phase0D synthetic-shot-0d.1, awaiting owner review. The Phase0C sections below are retained historical methodology; the Phase0D section supersedes candidate rules only. See [hardening report](phase0d-model-hardening.md).

No coefficient was fitted, selected against held-out football, or adjusted to conceal the discovered bias. These ranges are diagnostic hypothesis ranges, not confidence intervals.

37 cases: line-exposure coefficient0/.0625/.125/.25/.5; global scale0/.5/1/1.5/2; and27 baseline combinations (pseudo-minutes15/45/90, prior shot rate.06/.12/.20, quality.05/.10/.18). All outputs finite. Full numeric outputs in [experiment JSON](results/phase0c-experiments.json).

S04 high-line-only change, analytical win delta:

| Line-exposure coefficient | Win delta pp |
|---|---|
| 0 | +1.8955 |
| 0.0625 | +1.1807 |
| 0.125 | +0.4493 |
| 0.25 | -1.0590 |
| 0.5 | -4.2214 |

The sign reverses between .125 and .25. A result described as a tactical recommendation would therefore be unjustified. Structural uncertainty exceeds numerical precision. Varying sample count cannot resolve it.

## Finite exploit search

330 candidates/scenario: five formations times (64 binary combinations of six controls, neutral controls, all-max controls plus maximum legal attacking instructions). Total1980 evaluations, analytical probabilities, no noisy ranking. Not exhaustive over continuous inputs or all instruction combinations. Each candidate retains fixed opponent policy and satisfies rate/quality caps.

3-5-2 is best neutral formation and best catalog formation in all six scenarios. For neutral S01, win delta pp:4-3-3=0;4-2-3-1=+.0984;4-4-2=+.1857;3-4-3=-.9649;3-5-2=+2.5458. This is a material formation-dominance risk, not a successful balance result. Likely structural cause: R05 rewards cover plus second striker without conserving attacking opportunity lost elsewhere. Broad fictional position eligibility does not enforce real personnel tradeoffs.

Six coefficient ablations (unchanged, remove box, cover, midfield, wide-back terms, or all R05) are recorded. No single ablation reliably cures dominance. Removing all R05 changes best formation for S02/S03/S04 to3-4-3/4-3-3/3-4-3 but leaves3-5-2 narrowly best in S01/S05/S06. No ablation was adopted as a replacement default.

All-max4-3-3 win deltas S01..S06: +4.1537,+4.3837,-3.3506,-3.7866,+3.0169,+4.2103pp. Aggression has contextual downsides, including increased concession quality; it is not universally best. Winning catalog tactics vary with scenario despite persistent formation bias.

Deleting weak synthetic evidence raises the neutral-prior win estimate from16.8643% to27.0687%. This is a missing-evidence selection exploit if users control evidence availability. Production snapshots must be server-owned, immutable and completeness-labelled. Do not silently invent weaker priors to hide it.

## Smallest next experiment (requires approval)

Introduce an explicit opportunity budget across central, wide, box and defensive coverage, then test role redistributions and antagonistic scenario profiles with frozen evaluation cases. Verify no identical formation wins every neutral case and no policy dominates every counterpart; inspect tradeoffs rather than tune just to win these six fixtures. Separate rule-design assumptions from eventual empirical validation on permitted prefix-only data. Retain sign-reversal disclosure and test coefficient neighborhoods before product recommendations. This experiment is proposed, not implemented in0C.

## Phase 0D reproduced and revised sensitivity

Original37-case experiment rerun unchanged, with original output artifacts preserved. S04 unchanged4-3-3 at halftime0-0; alternative changes only defensive line .5->1. This table uses analytical W/D/L, fixed priors and no Monte Carlo sampling noise.

| Line-exposure coefficient | Original win delta pp | Candidate win delta pp |
|---|---|---|
| 0 | +1.8955 | +1.3520 |
| 0.0625 | +1.1807 | +0.6208 |
| 0.125 | +0.4493 | -0.1265 |
| 0.25 | -1.0590 | -1.6652 |
| 0.5 | -4.2214 | -4.8800 |

Original sign crosses between .125 and .25; candidate between .0625 and .125. This is competing attacking line-access versus rival counter/direct/box access, under uncertain coefficient magnitude. Baselines are identical across this sweep. No cap/bound ledger entries occur; activation conditions are fixed, positive-part terms stay on the same branch. This reversal is not sampling noise, a prior change, clipping or a discontinuous activation defect. Candidate differs because the revised conserved box-access term also responds to rival line. The reversal is retained, not tuned away.

### Lightweight local sensitivity

27 nominal/one-at-a-time/joint +/-25% coefficient cases; engineering assumption, not empirical confidence. For the original six intervention intents:

| Scenario | Nominal analytical win delta pp | Tested range pp | Classification |
|---|---|---|---|
| S01 | +0.0000 | +0.0000 to +0.0000 | directionally stable across tested assumptions |
| S02 | -0.0437 | -0.0546 to -0.0328 | directionally stable across tested assumptions |
| S03 | +0.6271 | +0.4115 to +0.8408 | directionally stable across tested assumptions |
| S04 | -5.1007 | -6.4662 to -3.7650 | directionally stable across tested assumptions |
| S05 | +0.9378 | +0.4189 to +1.4801 | directionally stable across tested assumptions |
| S06 | +0.6596 | +0.4145 to +0.9065 | insufficient evidence |

Additional policies whose local range crosses zero:

| Context / policy | Nominal win delta pp | Tested range pp |
|---|---|---|
| S01 / all_max | +1.2148 | -0.0640 to +2.5407 |
| neutral / all_max | +1.2148 | -0.0640 to +2.5407 |
| compact_short / all_attack_instructions | +0.0345 | -0.0371 to +0.1063 |
| late_trailing_counter / all_max | +0.0227 | -0.0125 to +0.0615 |

The repeated neutral context intentionally reproduces S01 under fully controlled comparisons. Insufficient evidence overrides interpretation of numeric direction; zero-effect no-change remains numerically identical. A stable sign is not calibration, nor proof that a tiny effect is distinguishable from sampling or structural error.

### Remaining strategy risks

4620 analytical catalog candidates across six original scenarios, six controlled opponent profiles and two late counterattack score contexts. Best catalog formations vary among4-3-3,4-4-2,3-5-2; no single formation wins every tested context.4-2-3-1 and3-4-3 never win this finite catalog: no claim of balanced strength or complete strategic coverage. Neutral-plan3-5-2 still leads several contexts through explicit defensive allocation; late/compact contexts can prefer others. We did not force equal performance.

All-attacking instructions improve all six original scenario win estimates but lose about.2172pp when protecting a1-0 lead at minute80 against the direct counter profile. Maximum mentality, pressing, line and combined aggression all have losing contexts. Finite corner sampling is not a proof against dominance in the continuous space, and no fatigue/adaptive opponent is modelled.

Missing weak evidence still changes the neutral-prior estimate upward; the mathematics is not concealed or arbitrarily penalized. Candidate evaluation now rejects mutations against a trusted snapshot hash, emits explicit missing/coverage warnings, and classifies incomplete evidence as insufficient. A caller allowed to replace the trusted hash could still fabricate a new snapshot; production server ownership is required. No public provider gate or upstream rights are cleared by this work.
