"""Checkpoint-only authored facts and conditional considerations; never raw source text."""
from dataclasses import dataclass, field
from collections import Counter
from ..domain import MatchState
from ..matches import digest
from ..schemas import SimulationResult
from scripts.feasibility.simulation.candidate_rules import allocation
from .schemas import EvidenceReference, AnalysisType


@dataclass
class EvidenceBundle:
    analysis_type: AnalysisType
    snapshot_id: str
    external_eligible: bool
    controlled_team_id: str
    simulation_id: str | None = None
    evidence: list[EvidenceReference] = field(default_factory=list)
    allowed: dict[str, list[str]] = field(default_factory=dict)
    required: dict[str, list[str]] = field(default_factory=dict)
    lineage: tuple = ()

    def add(self, section, text, category, fields, *, team="none", provenance=(), required=True):
        eid = f"E{len(self.evidence) + 1:03}"
        self.evidence.append(EvidenceReference(evidence_id=eid, category=category, team=team,
                             text=text, source_fields=tuple(fields), provenance=tuple(provenance) or self.lineage))
        self.allowed.setdefault(section, []).append(eid)
        if required:
            self.required.setdefault(section, []).append(eid)

    @property
    def content_hash(self):
        return digest({"analysis": self.analysis_type, "snapshot": self.snapshot_id,
                       "controlled_team_id": self.controlled_team_id,
                       "simulation": self.simulation_id, "external_eligible": self.external_eligible,
                       "evidence": [e.model_dump(mode="json") for e in self.evidence],
                       "allowed": self.allowed, "required": self.required})


def diagnosis(state: MatchState, team_id: str, *, external_eligible=False, snapshot_id=None):
    own = next((t for t in state.teams if t.team_id == team_id), None)
    if own is None:
        raise ValueError("Controlled team must participate in the match")
    rival = next(t for t in state.teams if t.team_id != team_id)
    bundle = EvidenceBundle("diagnosis", snapshot_id or state.snapshot_id, external_eligible, team_id)
    category = "synthetic" if state.source_type == "synthetic" else "observed"
    situation = "trailing" if own.score < rival.score else "leading" if own.score > rival.score else "level"
    bundle.add("situation", f"The controlled team is {situation}, {own.score}–{rival.score}, at minute {state.minute:g} ({state.period}). "
               f"The model uses {state.remaining_minutes:g} remaining regulation minutes.", category,
               ("score", "minute", "period", "remaining_minutes"), team="both", provenance=state.provenance)
    for label, team in (("controlled", own), ("opposition", rival)):
        shots = team.evidence.shots
        bundle.add("observations", (f"The {label} team has {shots} checkpoint shots." if shots is not None
                   else f"The {label} team's checkpoint shot count is unavailable; it is not zero."),
                   category if shots is not None else "unknown", (f"teams.{label}.evidence.shots",),
                   team=label, provenance=team.provenance)
        bundle.add("observations", f"The {label} team's reported starting formation is {team.starting_formation or 'unavailable'}. "
                   "This does not establish its current formation.", category if team.starting_formation else "unknown",
                   (f"teams.{label}.starting_formation",), team=label, provenance=team.provenance, required=False)
        quality = team.evidence.quality_sum
        if quality is not None:
            bundle.add("observations", f"The {label} team's supplied checkpoint shot-quality sum is {quality:g} "
                       f"across {team.evidence.shots_with_quality} covered shots; coverage is not assumed complete.",
                       category, (f"teams.{label}.evidence.quality_sum", f"teams.{label}.evidence.shots_with_quality"),
                       team=label, provenance=team.provenance, required=False)
    bundle.add("problems", ("Chasing the score creates a reason to investigate attacking access, but committing resources can reduce defensive cover."
               if situation == "trailing" else "Protecting a lead requires weighing defensive cover against the cost of surrendering attacking access."
               if situation == "leading" else "With the score level, weigh additional attacking access against the spaces conceded by extra commitment."),
               "derived", ("score", "rules.C01", "rules.C02"), team="controlled")
    bundle.add("considerations", "Manually compare a central-versus-wide resource balance. More width can take resources away from central and box access; it is not universally beneficial.",
               "assumed", ("rules.C01", "model.role_budget"), team="controlled")
    resources = allocation(own.original_plan.to_kernel())
    bundle.add("considerations", f"The original model plan {own.original_plan.formation} allocates "
               f"cover {resources.cover:.3f}, central {resources.central:.3f}, wide {resources.wide:.3f} and box {resources.box:.3f} "
               "of its conserved outfield resource budget. These are derived role assumptions, not observed player movement. "
               "Forward instructions transfer resources into the box and can reduce cover.", "derived",
               ("teams.controlled.original_plan", "model.role_budget"), team="controlled", required=False)
    if rival.profile.defensive_width < .5:
        bundle.add("considerations", "The model's opposition width profile is compact. Investigate wide access while retaining box support; compactness is a modelling input, not a verified current defensive observation.",
                   "assumed", ("teams.opposition.profile.defensive_width", "rules.C01"), team="opposition", required=False)
    if rival.profile.counter_threat > .5:
        bundle.add("considerations", "The assumed opposition counter threat makes defensive cover and line height useful manual comparisons; a higher line can expose space behind it.",
                   "assumed", ("teams.opposition.profile.counter_threat", "rules.C04"), team="opposition", required=False)
    directness = rival.original_plan.tactics.directness
    pressing_context = ("The assumed opposition buildup is relatively short: extra pressure has a positive shot-access channel, with escape and exposure costs still possible."
                        if directness < .5 else "The assumed opposition buildup is relatively direct: extra pressure can be bypassed, so inspect cover before committing."
                        if directness > .5 else "At the opposition's neutral assumed directness, the pressing-versus-buildup shot-access term is neutral. Press escape and other costs still matter.")
    bundle.add("considerations", pressing_context + " This is a rule interpretation, not observed pressing performance.",
               "assumed", ("teams.opposition.original_plan.tactics.directness", "rules.C03"), team="opposition", required=False)
    bundle.add("risks", "Pressing interacts with opposition directness; higher tempo can trade chance quality for attacking commitment. Current pressing effectiveness and player performance are not established by these inputs.",
               "assumed", ("rules.C02", "rules.C03"), team="both")
    bundle.add("missing", "Verified current formations, tracking-based pressing effectiveness and player performance assessments are unavailable. No future continuation is used.",
               "unknown", ("teams.current_formation_status", "missing_data"))
    bundle.add("assumptions", f"Opposition defensive width {rival.profile.defensive_width:g} and counter threat {rival.profile.counter_threat:g} are {rival.profile.status} inputs. "
               "Both policies use uncalibrated tactical rules; the opposition policy remains fixed. Regulation duration omits stoppage time.",
               "assumed", ("teams.opposition.profile", "model.regulation_policy", "model.coefficients"), team="opposition")
    return bundle


def direction(value: float) -> str:
    return "increased" if value > 1e-9 else "decreased" if value < -1e-9 else "unchanged"


RULE_TEXT = {
    "C01": "Conserved central, wide and box access interacts with the fixed block; defensive cover protects chance quality.",
    "C02": "Attacking commitment increases opportunity but can expose the other side; faster tempo can reduce chance quality.",
    "C03": "Pressing interacts with direct buildup, while direct escape can expose an opposing press.",
    "C04": "Line height trades attacking access against counter space and low-block protection.",
    "C05": "Directness trades shot frequency against shot quality, conditional on the opposing line.",
    "BOUND": "A transformed-space safety bound limits the combined tactical effect.",
    "PARAMETER_BOUND": "An absolute numerical safety bound limits the resulting rate or quality.",
}


def explanation(result: SimulationResult, simulation_id: str, *, external_eligible=False):
    bundle = EvidenceBundle("explanation", result.snapshot_id, external_eligible,
                            result.context.controlled_team_id, simulation_id)
    bundle.lineage = result.provenance
    payload = result.explanation
    identical = result.baseline_plan == result.alternative_plan
    delta = payload.analytical_delta_pp.win
    bundle.add("overall", ("The configurations are identical: there is no tactical change or modelled outcome difference."
               if identical else f"The nominal analytical controlled-team win probability is {direction(delta)} "
               f"({delta:+.6f} percentage points). This is an uncalibrated hypothetical comparison."),
               "simulated", ("explanation.analytical_delta_pp.win", "baseline_plan", "alternative_plan"), team="controlled")
    before_p, after_p = result.baseline.probabilities, result.alternative.probabilities
    bundle.add("overall", f"Sampled controlled-team win/draw/loss probabilities: baseline {before_p.win:.6f}/{before_p.draw:.6f}/{before_p.loss:.6f}, "
               f"alternative {after_p.win:.6f}/{after_p.draw:.6f}/{after_p.loss:.6f}. Sampling can hide tiny analytical differences; neither is an actual match forecast.",
               "simulated", ("baseline.probabilities", "alternative.probabilities"), team="controlled")
    if identical:
        bundle.add("changes", "No formation, assignment, team-control or individual-instruction changes were submitted.",
                   "derived", ("explanation.tactical_changes",), team="controlled")
    else:
        changes = []
        for change in payload.tactical_changes:
            if change.field == "formation":
                changes.append(f"Formation {change.before} → {change.after}")
            elif change.field == "tactics":
                changes.extend(f"{key} {getattr(change.before, key):g} → {getattr(change.after, key):g}"
                               for key in type(change.before).model_fields
                               if getattr(change.before, key) != getattr(change.after, key))
            elif change.field == "instructions":
                before_counts = Counter(i.action for i in change.before)
                after_counts = Counter(i.action for i in change.after)
                counts = ", ".join(f"{action.replace('_', ' ')} {before_counts[action]} → {after_counts[action]}"
                                   for action in sorted(before_counts.keys() | after_counts.keys()))
                changes.append("Manual individual instructions: " + counts)
            else:
                before_slots = {a.slot: a.player_id for a in change.before}
                moved = sum(before_slots[a.slot] != a.player_id for a in change.after)
                changes.append(f"Manual player assignments changed in {moved} slots")
        bundle.add("changes", "; ".join(changes) + ". Opposition policy is unchanged.", "derived",
                   ("explanation.tactical_changes", "opposition_policy"), team="controlled")
    for label, section, team_id in (("controlled", "attacking", result.context.controlled_team_id),
                                    ("opposition", "defensive", result.context.opposition_team_id)):
        before = next(p for p in payload.baseline.parameters if p.team_id == team_id)
        after = next(p for p in payload.alternative.parameters if p.team_id == team_id)
        bundle.add(section, f"The {label} team's expected remaining shots {direction(after.expected_remaining_shots-before.expected_remaining_shots)} "
                   f"({before.expected_remaining_shots:.6f} → {after.expected_remaining_shots:.6f}); expected remaining goals "
                   f"{direction(after.expected_remaining_goals-before.expected_remaining_goals)} "
                   f"({before.expected_remaining_goals:.6f} → {after.expected_remaining_goals:.6f}). "
                   f"Modelled chance quality {before.quality:.6f} → {after.quality:.6f}.",
                   "simulated", ("explanation.baseline.parameters", "explanation.alternative.parameters"), team=label)
    active = [e for e in result.rule_ledger if abs(e.contribution) > 1e-12]
    bundle.add("trade_offs", ("No tactical ledger contributions were activated." if not active else
               "Signed rule contributions describe modelling mechanisms, not measured causal effects. Both teams' opportunity and quality can respond while opposition policy stays fixed."),
               "assumed", ("rule_ledger",), team="both")
    # At most four optional effects plus the mandatory qualification fit the panel bound.
    for entry in sorted(active, key=lambda e: abs(e.contribution), reverse=True)[:4]:
        team = "controlled" if entry.team_id == result.context.controlled_team_id else "opposition"
        bundle.add("trade_offs", f"{entry.rule_id}: {team} {entry.variable} contribution {entry.contribution:+.6f}. "
                   + RULE_TEXT[entry.rule_id], "simulated", ("rule_ledger",), team=team, required=False)
    sensitivity = payload.sensitivity.win
    uncertainty = ("The tested win-difference sensitivity range crosses zero: the apparent direction depends on the tested assumptions."
                   if sensitivity.crosses_zero else "The win-difference direction is stable within the tested coefficient perturbations."
                   if sensitivity.direction_stable else "The win-difference direction is sensitive to the tested assumptions.")
    if "insufficient" in sensitivity.classification:
        uncertainty = "Evidence is insufficient for a supported directional conclusion, regardless of the diagnostic numerical range. " + uncertainty
    bundle.add("sensitivity", uncertainty + f" Tested range [{sensitivity.range_pp[0]:+.6f}, {sensitivity.range_pp[1]:+.6f}] "
               "percentage points. This is an engineering sensitivity range, not a calibrated confidence interval or statistical significance test.",
               "simulated", ("explanation.sensitivity.win",), team="controlled")
    bundle.add("experiments", "Manually change one tactical intention at a time and compare attacking access with defensive exposure. Keep the checkpoint fixed; use the effect ledger and sensitivity before treating a nominal gain as useful.",
               "assumed", ("explanation.tactical_changes", "rule_ledger", "explanation.sensitivity"), team="controlled")
    bundle.add("limitations", "Uncalibrated illustrative coefficients, baseline priors and constant-rate continuation cannot establish what would happen in the actual match. Fixed opposition omits manager adaptation; sampled timelines are hypothetical and contain no actual future events.",
               "assumed", ("explanation.assumptions", "explanation.limitations", "opposition_policy"))
    bundle.add("limitations", "Missing and partial checkpoint evidence remains missing; additional simulation runs reduce Monte Carlo error, not structural model uncertainty.",
               "unknown", ("explanation.missing_evidence", "paired_delta_mc_se_pp"))
    return bundle
