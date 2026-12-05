"""Phase 0D candidate: conserved positional resources, not calibrated football weights."""

from dataclasses import dataclass
from types import MappingProxyType

from .contracts import FORMATIONS, Plan, Team

CANDIDATE_VERSION = "synthetic-shot-0d.1"
ALLOCATION_VERSION = "role-budget-0d.1"
# cover, central attack, wide attack, box attack; each outfield player has one unit.
ROLE_ALLOCATION = MappingProxyType({
    "GK": (0.0, 0.0, 0.0, 0.0),
    "CB": (1.0, 0.0, 0.0, 0.0),
    "FB": (0.5, 0.1, 0.4, 0.0),
    "WB": (0.2, 0.1, 0.6, 0.1),
    "DM": (0.6, 0.4, 0.0, 0.0),
    "CM": (0.2, 0.7, 0.0, 0.1),
    "AM": (0.0, 0.6, 0.1, 0.3),
    "W": (0.0, 0.1, 0.6, 0.3),
    "ST": (0.0, 0.0, 0.1, 0.9),
})
SUPPORT_TRANSFER = 0.15
FORWARD_TRANSFER = 0.30
LATERAL_TRANSFER = 0.25
WIDTH_TRANSFER = 0.25
INITIATIVE_WEIGHTS = (0.5, 0.5)  # mentality, tempo: one shared initiative channel


@dataclass(frozen=True, slots=True)
class CandidateCoefficients:
    structure_rate: float = 0.45
    cover_quality: float = 0.45
    initiative_rate: float = 0.20
    initiative_exposure_quality: float = 0.20
    rushed_quality: float = 0.10
    press_rate: float = 0.12
    press_escape_quality: float = 0.10
    line_rate: float = 0.10
    line_exposure_quality: float = 0.25
    block_quality: float = 0.10
    direct_rate: float = 0.08
    direct_quality: float = 0.08


CANDIDATE_RULES = {
    "C01": "Conserved central/wide/box resources face the fixed block; cover protects the other team's quality.",
    "C02": "Mentality and tempo share an initiative channel; extra initiative exposes transitions and tempo can rush chances.",
    "C03": "Pressure disrupts short buildup but direct play can bypass it.",
    "C04": "Line height trades attacking access against counter space; a low block may protect quality.",
    "C05": "Directness changes shot access and quality conditional on the opposing line.",
}


@dataclass(frozen=True, slots=True)
class Allocation:
    cover: float
    central: float
    wide: float
    box: float


def allocation(plan: Plan) -> Allocation:
    """Transfers conserve ten outfield units before normalization; no formation-ID lookup bonus."""
    instructions = {i.player_id: i.action for i in plan.instructions}
    totals = [0.0] * 4
    for assignment in sorted(plan.assignments, key=lambda a: a.slot):
        values = list(ROLE_ALLOCATION[FORMATIONS[plan.formation][assignment.slot]])
        action = instructions.get(assignment.player_id, "hold_position")
        if action in ("support_attack", "get_forward"):
            fraction = SUPPORT_TRANSFER if action == "support_attack" else FORWARD_TRANSFER
            moved = sum(values[:3]) * fraction
            values[:3] = [v * (1 - fraction) for v in values[:3]]
            values[3] += moved
        elif action == "stay_wide":
            moved = (values[1] + values[3]) * LATERAL_TRANSFER
            values[1] *= 1 - LATERAL_TRANSFER
            values[3] *= 1 - LATERAL_TRANSFER
            values[2] += moved
        elif action == "move_inside":
            moved = values[2] * LATERAL_TRANSFER
            values[2] -= moved
            values[1] += moved
        for index, value in enumerate(values):
            totals[index] += value / 10
    width = 2 * plan.tactics.width - 1
    if width >= 0:
        fraction = width * WIDTH_TRANSFER
        moved = (totals[1] + totals[3]) * fraction
        totals[1] *= 1 - fraction
        totals[3] *= 1 - fraction
        totals[2] += moved
    else:
        moved = totals[2] * -width * WIDTH_TRANSFER
        totals[2] -= moved
        totals[1] += moved / 2
        totals[3] += moved / 2
    return Allocation(*totals)


def initiative(plan: Plan) -> float:
    return (INITIATIVE_WEIGHTS[0] * (2 * plan.tactics.mentality - 1)
            + INITIATIVE_WEIGHTS[1] * (2 * plan.tactics.tempo - 1))


def candidate_terms(team: Team, own: Plan, rival: Team, other: Plan,
                    c: CandidateCoefficients) -> dict[tuple[str, str], float]:
    f, o = allocation(own), allocation(other)
    t, r = own.tactics, other.tactics
    press, opp_press = 2 * t.pressing - 1, 2 * r.pressing - 1
    line, opp_line = 2 * t.line - 1, 2 * r.line - 1
    tempo, direct = 2 * t.tempo - 1, 2 * t.directness - 1
    counter = team.profile.counter_threat
    return {
        ("C01", "log_rate"): c.structure_rate * (f.central
            + f.wide * (1 - 2 * rival.profile.defensive_width) + f.box * (0.5 + r.line)),
        ("C01", "logit_quality"): -c.cover_quality * o.cover * (0.5 + 0.5 * counter),
        ("C02", "log_rate"): c.initiative_rate * initiative(own),
        ("C02", "logit_quality"): -c.rushed_quality * max(tempo, 0)
            + c.initiative_exposure_quality * max(initiative(other), 0) * (0.5 + 0.5 * counter),
        ("C03", "log_rate"): c.press_rate * press * (1 - 2 * r.directness),
        ("C03", "logit_quality"): c.press_escape_quality * max(opp_press, 0) * t.directness * t.tempo,
        ("C04", "log_rate"): c.line_rate * line,
        ("C04", "logit_quality"): c.line_exposure_quality * max(opp_line, 0) * t.directness * counter
            - c.block_quality * max(-opp_line, 0) * (0.5 + 0.5 * counter),
        ("C05", "log_rate"): c.direct_rate * direct * (0.5 + r.line / 2),
        ("C05", "logit_quality"): -c.direct_quality * max(direct, 0) * (1 - r.line),
    }
