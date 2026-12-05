"""Symmetric contextual hypotheses; no coefficients are fitted football facts."""

from __future__ import annotations

from dataclasses import asdict, dataclass
import math
from .baseline import Parameters
from .contracts import FORMATIONS, ModelConfig, Plan, Snapshot, Team, finite
from .candidate_rules import CandidateCoefficients, CANDIDATE_RULES, allocation, candidate_terms


@dataclass(frozen=True, slots=True)
class Coefficients:
    press_rate: float = 0.12
    press_escape_quality: float = 0.10
    line_exposure_quality: float = 0.25
    width_rate: float = 0.14
    wing_support_rate: float = 0.10
    wing_exposure_quality: float = 0.22
    midfield_rate: float = 0.20
    box_quality: float = 0.08
    cover_quality: float = 0.18
    attack_rate: float = 0.16
    support_quality: float = 0.08
    attack_exposure_quality: float = 0.22
    block_rate: float = 0.10
    block_quality: float = 0.10
    tempo_rate: float = 0.12
    rushed_quality: float = 0.10
    turnover_quality: float = 0.14
    direct_rate: float = 0.08
    direct_quality: float = 0.08


RULES = {
    "R01": "Pressing can disrupt short buildup; direct opponents can escape pressure.",
    "R02": "A high opponent line exposes space to direct counterattacks.",
    "R03": "Width and nominal wide occupation interact with opponent defensive width.",
    "R04": "Wide-back support adds attack but exposes transition channels when cover is limited.",
    "R05": "Central numbers, box presence and positional cover affect different model channels.",
    "R06": "Mentality and non-wide-back attacking support add opportunity and defensive exposure.",
    "R07": "A low line reduces attacking opportunity and may protect against chance quality.",
    "R08": "Tempo adds shots, can rush finishing and can expose turnovers.",
    "R09": "Direct passing trades shot frequency for quality conditional on the opposing line.",
}


@dataclass(frozen=True, slots=True)
class Features:
    central: float
    strikers: int
    cover: float
    wide_occupation: float
    wing_support: float
    attack_support: float


@dataclass(frozen=True, slots=True)
class Effect:
    rule_id: str
    team_id: str
    variable: str
    baseline_term: float
    alternative_term: float
    contribution: float
    triggering_conditions: str
    explanation: str
    status: str = "uncalibrated modelling hypothesis"


def features(plan: Plan) -> Features:
    positions = FORMATIONS[plan.formation]
    roles = {a.player_id: positions[a.slot] for a in plan.assignments}
    wing = 0.15 * positions.count("WB") / 2
    attack = lateral = 0.0
    for instruction in plan.instructions:
        amount = {"support_attack": 0.5, "get_forward": 1.0}.get(instruction.action, 0.0)
        if roles[instruction.player_id] in ("FB", "WB"):
            wing += amount / 2
        else:
            attack += amount / 10
        lateral += {"stay_wide": 1.0, "move_inside": -1.0}.get(instruction.action, 0.0) / 10
    return Features(sum(positions.count(role) for role in ("DM", "CM", "AM")) / 5,
                    positions.count("ST"),
                    (positions.count("CB") + 0.5 * positions.count("DM") + 0.25 * positions.count("CM")) / 5,
                    positions.count("W") / 2 + lateral,
                    min(1.0, wing), attack)


def terms(team: Team, own: Plan, rival: Team, other: Plan, c: Coefficients) -> dict[tuple[str, str], float]:
    """Absolute feature scores are differenced against the frozen original, not fitted rates."""
    f, o = features(own), features(other)
    t, r = own.tactics, other.tactics
    press, opp_press = 2 * t.pressing - 1, 2 * r.pressing - 1
    line, opp_line = 2 * t.line - 1, 2 * r.line - 1
    tempo, opp_tempo = 2 * t.tempo - 1, 2 * r.tempo - 1
    width = 2 * t.width - 1 + 0.25 * (f.wide_occupation - 1)
    attack, opp_attack = 2 * t.mentality - 1 + 0.8 * f.attack_support, 2 * r.mentality - 1 + 0.8 * o.attack_support
    direct = 2 * t.directness - 1
    return {
        ("R01", "log_rate"): c.press_rate * press * (1 - 2 * r.directness),
        ("R01", "logit_quality"): c.press_escape_quality * max(opp_press, 0) * t.directness * t.tempo,
        ("R02", "logit_quality"): c.line_exposure_quality * max(opp_line, 0) * t.directness * team.profile.counter_threat,
        ("R03", "log_rate"): c.width_rate * width * (1 - 2 * rival.profile.defensive_width),
        ("R04", "log_rate"): c.wing_support_rate * f.wing_support * (1 - 0.5 * rival.profile.defensive_width),
        ("R04", "logit_quality"): c.wing_exposure_quality * o.wing_support * team.profile.counter_threat * t.directness / (0.5 + o.cover),
        ("R05", "log_rate"): c.midfield_rate * (f.central - o.central),
        ("R05", "logit_quality"): c.box_quality * (f.strikers - 1) - c.cover_quality * o.cover,
        ("R06", "log_rate"): c.attack_rate * attack,
        ("R06", "logit_quality"): c.support_quality * f.attack_support + c.attack_exposure_quality * max(opp_attack, 0) * (0.5 + 0.5 * team.profile.counter_threat),
        ("R07", "log_rate"): c.block_rate * line,
        ("R07", "logit_quality"): -c.block_quality * max(-opp_line, 0) * (0.5 + 0.5 * team.profile.counter_threat),
        ("R08", "log_rate"): c.tempo_rate * tempo,
        ("R08", "logit_quality"): -c.rushed_quality * max(tempo, 0) + c.turnover_quality * max(opp_tempo, 0) * team.profile.counter_threat,
        ("R09", "log_rate"): c.direct_rate * direct * (0.5 + r.line / 2),
        ("R09", "logit_quality"): -c.direct_quality * max(direct, 0) * (1 - r.line),
    }


def apply(snapshot: Snapshot, alternative: Plan, baseline: tuple[Parameters, ...],
          config: ModelConfig = ModelConfig(), coefficients: Coefficients | CandidateCoefficients = Coefficients()) -> tuple[tuple[Parameters, ...], tuple[Effect, ...]]:
    for key, value in asdict(coefficients).items():
        finite(value, 0, 1, key)
    ledger = []
    output = []
    original = {t.team_id: t.original_plan for t in snapshot.teams}
    changed = {**original, snapshot.controlled_team_id: alternative}
    candidate = isinstance(coefficients, CandidateCoefficients)
    evaluate_terms = candidate_terms if candidate else terms
    rule_registry = CANDIDATE_RULES if candidate else RULES
    extract_features = allocation if candidate else features
    for index, team in enumerate(snapshot.teams):
        rival = snapshot.teams[1 - index]
        before = evaluate_terms(team, original[team.team_id], rival, original[rival.team_id], coefficients)
        after = evaluate_terms(team, changed[team.team_id], rival, changed[rival.team_id], coefficients)
        totals = {"log_rate": 0.0, "logit_quality": 0.0}
        for (rule_id, variable), value in after.items():
            delta = config.coefficient_scale * (value - before[(rule_id, variable)])
            totals[variable] += delta
            if delta != 0:
                ledger.append(Effect(rule_id, team.team_id, variable, before[(rule_id, variable)], value, delta,
                                     f"own={asdict(changed[team.team_id].tactics)}; rival={asdict(changed[rival.team_id].tactics)}; "
                                     f"own_features={asdict(extract_features(changed[team.team_id]))}; rival_profile={asdict(rival.profile)}",
                                     rule_registry[rule_id]))
        for variable, limit in (("log_rate", config.max_log_rate_delta), ("logit_quality", config.max_logit_quality_delta)):
            bounded = max(-limit, min(limit, totals[variable]))
            if bounded != totals[variable]:
                ledger.append(Effect("BOUND", team.team_id, variable, totals[variable], bounded,
                                     bounded - totals[variable], f"global signed sum limited to +/-{limit}",
                                     "Safety cap; not a football effect."))
            totals[variable] = bounded
        base = baseline[index]
        # Preserve the same float exactly on a no-op; avoid logit round-trip drift.
        raw_rate = base.shots_per_minute if totals["log_rate"] == 0 else base.shots_per_minute * math.exp(totals["log_rate"])
        rate = min(config.max_rate, raw_rate)
        if totals["logit_quality"] == 0:
            raw_quality = base.quality
        else:
            logit = math.log(base.quality / (1 - base.quality)) + totals["logit_quality"]
            raw_quality = 1 / (1 + math.exp(-logit))
        quality = min(config.max_quality, max(config.min_quality, raw_quality))
        bounded = False
        for variable, raw, actual in (("shots_per_minute", raw_rate, rate), ("quality_probability", raw_quality, quality)):
            if actual != raw:
                bounded = True
                ledger.append(Effect("PARAMETER_BOUND", team.team_id, variable, raw, actual, actual - raw,
                                     "absolute parameter bounds", "Safety correction in the variable's native units.", "safety bound, not a football effect"))
        trace = base.provenance + (("tactical parameter bound active",) if bounded else ())
        output.append(Parameters(team.team_id, rate, quality, base.horizon, trace))
    return tuple(output), tuple(ledger)
