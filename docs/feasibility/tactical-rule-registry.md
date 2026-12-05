# Phase 0C tactical rule registry

> Current model candidate: Phase0D synthetic-shot-0d.1, awaiting owner review. The Phase0C sections below are retained historical methodology; the Phase0D section supersedes candidate rules only. See [hardening report](phase0d-model-hardening.md).

All entries are uncalibrated modelling hypotheses. No formation-name bonus is used. The immutable opposition plan is evaluated symmetrically with the controlled team's changed features. Exact equations are the return mapping in [tactical_rules.py](../../scripts/feasibility/simulation/tactical_rules.py); the file is part of the recorded implementation hash. Each rule's rate and quality terms are differenced against the frozen original, then bounded as described in [methodology](simulation-methodology.md).

| ID | Context and hypothesized effect |
|---|---|
| R01 | Pressing can disrupt short buildup; direct opponents can escape pressure. |
| R02 | A high opponent line exposes space to direct counterattacks. |
| R03 | Width and nominal wide occupation interact with opponent defensive width. |
| R04 | Wide-back support adds attack but exposes transition channels when cover is limited. |
| R05 | Central numbers, box presence and positional cover affect different model channels. |
| R06 | Mentality and non-wide-back attacking support add opportunity and defensive exposure. |
| R07 | A low line reduces attacking opportunity and may protect against chance quality. |
| R08 | Tempo adds shots, can rush finishing and can expose turnovers. |
| R09 | Direct passing trades shot frequency for quality conditional on the opposing line. |

## Controls and role features

Mentality, pressing, line, width, tempo and directness are continuous normalized [0,1], neutral .5; experiments use neutral and extremes. Mentality/pressing/line/width/tempo/directness affect R06/R01/R02+R07/R03/R08/R09 respectively. Directness also gates pressure escape and transition exposure. Defensive width and counter threat are frozen opponent/team profiles, not adjustable opponent tactics.

Formation role slots determine central numbers, strikers, cover, wide occupation and wide-back support. Exact role slots and per-role allowed instruction sets live in [contracts.py](../../scripts/feasibility/simulation/contracts.py). Instructions: hold_position, support_attack, get_forward, stay_wide, move_inside. Hold is an explicit neutral/validation choice. Support/forward change wing or central attack support; stay-wide/inside change width occupation. One instruction per player; illegal role/action combinations are rejected. These are tactical intents, not physical positional tracking.

Feature weights are also assumptions: central=(DM+CM+AM)/5; cover=(CB+.5*DM+.25*CM)/5; strikers=count(ST); wide_occupation=W/2+(stay_wide-move_inside)/10. Wing support=min(1,.15*WB/2+wide-back attacking instruction amounts/2). Other attack support=non-wide-back instruction amounts/10. Support amount=.5 and get-forward=1; other amounts=0. Width term uses centered width+.25*(wide_occupation-1). Mentality term adds .8*attack_support. Centered controls are2*x-1. R04 uses denominator .5+rival_cover, width factor1-.5*rival_defensive_width; exposure factors include .5+.5*counter_threat. R09 rate factor=.5+rival_line/2. These constants are heuristic normalizers, not fitted observations.

## Default coefficients

| Coefficient | Value |
|---|---|
| press_rate | 0.12 |
| press_escape_quality | 0.1 |
| line_exposure_quality | 0.25 |
| width_rate | 0.14 |
| wing_support_rate | 0.1 |
| wing_exposure_quality | 0.22 |
| midfield_rate | 0.2 |
| box_quality | 0.08 |
| cover_quality | 0.18 |
| attack_rate | 0.16 |
| support_quality | 0.08 |
| attack_exposure_quality | 0.22 |
| block_rate | 0.1 |
| block_quality | 0.1 |
| tempo_rate | 0.12 |
| rushed_quality | 0.1 |
| turnover_quality | 0.14 |
| direct_rate | 0.08 |
| direct_quality | 0.08 |

All coefficient inputs must be finite [0,1]; global scale [0,2]. This validates input, not plausibility. Signed log-rate/logit-quality safety caps are .5/.6. Native rate/quality caps are distinct ledger corrections. Every nonzero Effect records rule ID, team, variable, baseline/alternative term, scaled signed contribution, trigger conditions, explanation and hypothesis status. BOUND entries reconcile transformed sums; PARAMETER_BOUND entries reconcile native-unit clipping.

## Verification and failure modes

E02 pressure versus short/direct buildup; E03 line versus counter threat; E04 width versus defensive width; E05 attack/exposure tradeoff; E06 formations; E07 horizon; E10 finite extreme catalog. Unit tests additionally check instructions, ledger reconciliation, no-op at caps, fixed opponent and coefficient reversal. All pass internally. Formation ordering is biased toward3-5-2 in all six scenarios: no empirical validity or balanced game design is established. R05 opportunity rewards omit sufficient costs for role redistribution; removing individual coefficients does not reliably remove the bias. See [sensitivity](coefficient-sensitivity.md).

## Phase 0D candidate and audit

Candidate `synthetic-shot-0d.1`, allocation `role-budget-0d.1`. All effects below are uncalibrated hypotheses. Coefficients are centrally defined in [candidate_rules.py](../../scripts/feasibility/simulation/candidate_rules.py). The original nine-rule implementation remains the default legacy research path solely for reproducibility; callers explicitly select CandidateCoefficients to use the candidate. This phase does not authorize production adoption.

### Complete original-rule interaction audit

For every row, both teams are evaluated symmetrically; an unchanged opponent plan still has changed effectiveness when the user changes its counterpart. All transformed contributions share signed aggregation bounds +/- .5 log-rate and +/- .6 logit-quality; absolute rate [0,.5], quality [.005,.5]. Individual coefficients are validated [0,1], not empirically bounded. Zero deltas do not activate ledger entries. All entries are modelling assumptions; none has fitted tactical-effect evidence.

| Old rule | Trigger / affected side and variable | Nominal coefficients; related mechanisms | Finding / disposition |
|---|---|---|---|
| R01 | Own centered press vs rival directness -> own log-rate; rival positive press, own directness/tempo -> own logit-quality | .12/.10; overlaps territory/turnover interpretation | Keep pressure/escape as C03; no extra press multiplier inside structural allocation |
| R02 | Rival positive line, own directness/counter threat -> own logit-quality | .25; related R07/R09 space | Merge into C04; retain context and competing effects, not guaranteed benefit |
| R03 | Own width/wide occupation vs rival defensive width -> own log-rate | .14; overlaps R04/R05 territorial occupation | Replace additive width bonus by conserved central/box-to-wide transfer, evaluated once in C01 |
| R04 | Own wide-back support -> own log-rate; rival wide-back support/cover and own direct counter -> own logit-quality | .10/.22; overlaps R05 cover, R06 attacking support | Remove free WB boost/separate support multiplier; instruction resource transfers and rival cover protection in C01 |
| R05 | Central-number difference -> own log-rate; own extra striker/rival cover -> own logit-quality | .20/.08/.18; overlaps R03/R04/R06 role presence | Main source of unpriced positional gains; replace independent feature rewards by a single conserved role budget in C01 |
| R06 | Own mentality/non-wide support -> own log-rate/quality; rival attacking commitment -> own logit-quality | .16/.08/.22; overlaps R04/R08 attack opportunity | One shared mentality/tempo initiative channel C02; instructions transfer resources instead of adding another attack coefficient |
| R07 | Own line -> own log-rate; rival negative line/counter context -> own logit-quality | .10/.10; related R02/R09 | Merge into C04 line access/exposure/block; low line still has attack cost |
| R08 | Own tempo -> own log-rate and rushed quality; rival tempo/counter -> own logit-quality | .12/.10/.14; overlaps R06 transition exposure | Normalize tempo with mentality in C02; one initiative exposure term; retain rushed-quality tradeoff, drop separate turnover bonus |
| R09 | Own directness vs rival line -> own log-rate/quality | .08/.08; related R02/R07 | C05 retains frequency/quality tradeoff; related line-space interactions remain assumptions, not independent empirical evidence |

### Conserved role allocation

One resource unit per outfield player, zero for GK. Fractions are assumed opportunity allocation, not tracking data. Sum across10 players and divide by10; cover+central+wide+box=1. Formation names have no coefficient. Teams do not acquire extra personnel/resources by changing formation.

| Role | Cover | Central | Wide | Box |
|---|---|---|---|---|
| GK | 0.0 | 0.0 | 0.0 | 0.0 |
| CB | 1.0 | 0.0 | 0.0 | 0.0 |
| FB | 0.5 | 0.1 | 0.4 | 0.0 |
| WB | 0.2 | 0.1 | 0.6 | 0.1 |
| DM | 0.6 | 0.4 | 0.0 | 0.0 |
| CM | 0.2 | 0.7 | 0.0 | 0.1 |
| AM | 0.0 | 0.6 | 0.1 | 0.3 |
| W | 0.0 | 0.1 | 0.6 | 0.3 |
| ST | 0.0 | 0.0 | 0.1 | 0.9 |

Support/forward transfers15%/30% of a player's non-box allocation into box; cover and other resources fall proportionately. Stay-wide transfers25% of central+box into wide; move-inside transfers25% of wide into central. Hold retains the nominal allocation and validates intent. Width above neutral transfers up to25% of central+box to wide; below neutral transfers up to25% of wide equally into central/box. Transfers are applied per instruction, then team width. All preserve resource sum. Instruction eligibility remains in contracts.py; broad fictional eligibility is not a production player-strength assumption.

### Candidate interactions

Let c,w,b,v be own central/wide/box/cover shares; V rival cover; P/L/T/D centered own pressing/line/tempo/directness; p,l,d rival normalized pressing/line/directness; Lr/Pr centered rival line/press; z own frozen counter threat; W rival frozen defensive width. I=.5*centered mentality+.5*T; Ir is rival initiative.

| Rule | Own log-rate term | Own logit-quality term | Interpretation / related mechanism |
|---|---|---|---|
| C01 | structure_rate*(c+w*(1-2W)+b*(.5+l)) | -cover_quality*V*(.5+.5z) | Conserved role access and defensive protection; all formation/instruction/width effects pass here |
| C02 | initiative_rate*I | -rushed_quality*max(T,0)+initiative_exposure_quality*max(Ir,0)*(.5+.5z) | One normalized commitment channel, with exposure and rushed chance cost |
| C03 | press_rate*P*(1-2d) | press_escape_quality*max(Pr,0)*own_directness*own_tempo | Press/buildup and direct escape; no duplicate structural pressure term |
| C04 | line_rate*L | line_exposure_quality*max(Lr,0)*own_directness*z-block_quality*max(-Lr,0)*(.5+.5z) | Access versus high-line counter exposure/low-block protection |
| C05 | direct_rate*D*(.5+l/2) | -direct_quality*max(D,0)*(1-l) | Direct shot frequency versus quality tradeoff |

For each team, subtract original terms from alternative terms, multiply by global scale, sum signed contributions, clip once in transformed space, transform rate/quality and apply absolute safety limits. No sum of absolute bonuses or formation-specific normalization. Exact no-op bypasses floating round trips. Related line-space effects C01/C04/C05 and tempo/pressure-escape effects C02/C03 remain distinct assumed channels; they are not demonstrated independent causal effects. This is a residual structural uncertainty covered only partially by sensitivity.

| Candidate coefficient | Nominal | Allowed input bound |
|---|---|---|
| structure_rate | 0.45 | [0,1] |
| cover_quality | 0.45 | [0,1] |
| initiative_rate | 0.2 | [0,1] |
| initiative_exposure_quality | 0.2 | [0,1] |
| rushed_quality | 0.1 | [0,1] |
| press_rate | 0.12 | [0,1] |
| press_escape_quality | 0.1 | [0,1] |
| line_rate | 0.1 | [0,1] |
| line_exposure_quality | 0.25 | [0,1] |
| block_quality | 0.1 | [0,1] |
| direct_rate | 0.08 | [0,1] |
| direct_quality | 0.08 | [0,1] |

Global scale remains[0,2]. These broad validation limits are not recommended tuning ranges. Candidate result/ledger identifies model, snapshot/config/coefficient/implementation hashes. Ledger gives affected team, variable, signed transformed contribution, conditions and hypothesis label; safety corrections remain distinct. See [methodology](simulation-methodology.md) for probability and sensitivity semantics.
