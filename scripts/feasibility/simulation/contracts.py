"""Frozen, provider-independent feasibility inputs. All experiment evidence is synthetic."""

from __future__ import annotations

from dataclasses import asdict, dataclass
import hashlib
import json
import math
from types import MappingProxyType

MODEL_VERSION = "synthetic-shot-0c.1"
FORMATIONS = MappingProxyType({
    "4-3-3": ("GK", "FB", "CB", "CB", "FB", "CM", "CM", "CM", "W", "ST", "W"),
    "4-2-3-1": ("GK", "FB", "CB", "CB", "FB", "DM", "DM", "W", "AM", "W", "ST"),
    "4-4-2": ("GK", "FB", "CB", "CB", "FB", "W", "CM", "CM", "W", "ST", "ST"),
    "3-4-3": ("GK", "CB", "CB", "CB", "WB", "CM", "CM", "WB", "W", "ST", "W"),
    "3-5-2": ("GK", "CB", "CB", "CB", "WB", "CM", "DM", "CM", "WB", "ST", "ST"),
    "3-4-2-1": ("GK", "CB", "CB", "CB", "WB", "CM", "CM", "WB", "AM", "AM", "ST"),
})
OUTFIELD = ("FB", "CB", "WB", "DM", "CM", "AM", "W", "ST")
INSTRUCTIONS = MappingProxyType({
    "GK": ("hold_position",),
    "CB": ("hold_position", "support_attack"),
    "DM": ("hold_position", "support_attack", "move_inside"),
    "CM": ("hold_position", "support_attack", "get_forward", "move_inside"),
    **{position: ("hold_position", "support_attack", "get_forward", "stay_wide", "move_inside")
       for position in ("FB", "WB", "AM", "W", "ST")},
})


def finite(value: float, low: float, high: float, label: str) -> None:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or not low <= value <= high:
        raise ValueError(f"{label} must be finite in [{low}, {high}]")


@dataclass(frozen=True, slots=True)
class Player:
    player_id: str
    eligible_positions: tuple[str, ...]


@dataclass(frozen=True, slots=True)
class Assignment:
    slot: int
    player_id: str


@dataclass(frozen=True, slots=True)
class Instruction:
    player_id: str
    action: str


@dataclass(frozen=True, slots=True)
class Tactics:
    mentality: float = 0.5
    pressing: float = 0.5
    line: float = 0.5
    width: float = 0.5
    tempo: float = 0.5
    directness: float = 0.5


@dataclass(frozen=True, slots=True)
class Plan:
    formation: str
    assignments: tuple[Assignment, ...]
    tactics: Tactics = Tactics()
    instructions: tuple[Instruction, ...] = ()


@dataclass(frozen=True, slots=True)
class Profile:
    defensive_width: float = 0.5
    counter_threat: float = 0.5


@dataclass(frozen=True, slots=True)
class Evidence:
    shots: int | None = None
    quality_sum: float | None = None
    shots_with_quality: int | None = None
    category: str = "synthetic"


@dataclass(frozen=True, slots=True)
class Prior:
    shots_per_minute: float = 0.12
    quality: float = 0.10
    category: str = "assumed"


@dataclass(frozen=True, slots=True)
class Team:
    team_id: str
    players: tuple[Player, ...]
    original_plan: Plan
    evidence: Evidence
    profile: Profile = Profile()
    prior: Prior | None = None


@dataclass(frozen=True, slots=True)
class Snapshot:
    snapshot_id: str
    controlled_team_id: str
    teams: tuple[Team, Team]
    score: tuple[int, int]
    period: str
    minute: float
    remaining_minutes: float
    schema_version: str = "synthetic-matchstate-0c.1"
    provenance: tuple[str, ...] = ("independently constructed synthetic fixture",)
    assumptions: tuple[str, ...] = ("All numerical inputs synthetic or assumed; no calibration.",
                                     "Regulation clock only; stoppage time omitted.")


@dataclass(frozen=True, slots=True)
class ModelConfig:
    default_prior: Prior = Prior()
    pseudo_minutes: float = 45.0
    pseudo_shots: float = 10.0
    max_rate: float = 0.5
    min_quality: float = 0.005
    max_quality: float = 0.5
    max_log_rate_delta: float = 0.5
    max_logit_quality_delta: float = 0.6
    coefficient_scale: float = 1.0


def digest(value: object) -> str:
    return hashlib.sha256(json.dumps(asdict(value), sort_keys=True, separators=(",", ":"),
                                    allow_nan=False).encode()).hexdigest()


def validate_plan(team: Team, plan: Plan) -> None:
    if plan.formation not in FORMATIONS or type(plan.assignments) is not tuple or type(plan.instructions) is not tuple:
        raise ValueError("Unsupported formation or mutable plan")
    if len(plan.assignments) != 11 or {a.slot for a in plan.assignments} != set(range(11)):
        raise ValueError("Exactly eleven distinct formation slots required")
    if any(type(a.slot) is not int for a in plan.assignments):
        raise ValueError("Slot must be an integer")
    ids = [a.player_id for a in plan.assignments]
    if len(set(ids)) != 11 or set(ids) != {p.player_id for p in team.players}:
        raise ValueError("Use exactly the on-pitch players, once each")
    players = {p.player_id: p for p in team.players}
    roles = {a.player_id: FORMATIONS[plan.formation][a.slot] for a in plan.assignments}
    if sum(role == "GK" for role in roles.values()) != 1:
        raise ValueError("Exactly one goalkeeper required")
    for player_id, role in roles.items():
        if role not in players[player_id].eligible_positions:
            raise ValueError("Player in incompatible positional slot")
    if len({i.player_id for i in plan.instructions}) != len(plan.instructions):
        raise ValueError("Contradictory/multiple instructions for one player")
    for instruction in plan.instructions:
        if instruction.player_id not in roles or instruction.action not in INSTRUCTIONS[roles[instruction.player_id]]:
            raise ValueError("Incompatible player instruction")
    for name, value in asdict(plan.tactics).items():
        finite(value, 0, 1, name)


def validate(snapshot: Snapshot, alternative: Plan, config: ModelConfig = ModelConfig()) -> None:
    if not snapshot.snapshot_id or not isinstance(snapshot.snapshot_id, str):
        raise ValueError("Snapshot identity required")
    if snapshot.schema_version != "synthetic-matchstate-0c.1":
        raise ValueError("Unsupported numerical input schema")
    if type(snapshot.teams) is not tuple or len(snapshot.teams) != 2 or len({t.team_id for t in snapshot.teams}) != 2:
        raise ValueError("Two distinct immutable teams required")
    if snapshot.controlled_team_id not in {t.team_id for t in snapshot.teams}:
        raise ValueError("Controlled team must participate")
    finite(snapshot.minute, 0, 90, "minute")
    finite(snapshot.remaining_minutes, 0, 90, "remaining duration")
    if snapshot.remaining_minutes != 90 - snapshot.minute:
        raise ValueError("Ambiguous regulation horizon")
    valid_period = ((snapshot.period == "1H" and snapshot.minute < 45)
                    or (snapshot.period == "HT" and snapshot.minute == 45)
                    or (snapshot.period == "2H" and 45 <= snapshot.minute <= 90))
    if not valid_period:
        raise ValueError("Unsupported period or ambiguous clock")
    if type(snapshot.score) is not tuple or len(snapshot.score) != 2 or any(type(v) is not int or not 0 <= v <= 30 for v in snapshot.score):
        raise ValueError("Invalid score")
    if type(snapshot.provenance) is not tuple or type(snapshot.assumptions) is not tuple or not snapshot.provenance:
        raise ValueError("Immutable provenance/assumptions required")
    if any(not isinstance(value, str) or not value for value in snapshot.provenance + snapshot.assumptions):
        raise ValueError("Provenance/assumptions must be nonempty text")
    finite(config.pseudo_minutes, 1, 180, "pseudo minutes")
    finite(config.pseudo_shots, 1, 100, "pseudo shots")
    finite(config.max_rate, 0.01, 0.5, "rate bound")
    finite(config.min_quality, 0.001, 0.1, "quality floor")
    finite(config.max_quality, config.min_quality, 0.8, "quality ceiling")
    finite(config.max_log_rate_delta, 0, 1, "log rate bound")
    finite(config.max_logit_quality_delta, 0, 1.5, "logit quality bound")
    finite(config.coefficient_scale, 0, 2, "coefficient scale")
    priors = [config.default_prior]
    all_ids = []
    for team in snapshot.teams:
        if not isinstance(team.team_id, str) or not team.team_id or type(team.players) is not tuple or len(team.players) != 11:
            raise ValueError("Eleven immutable on-pitch players required; red cards unsupported")
        for player in team.players:
            if not isinstance(player.player_id, str) or not player.player_id or type(player.eligible_positions) is not tuple or not player.eligible_positions:
                raise ValueError("Player identity/immutable eligibility required")
            if any(p not in ("GK",) + OUTFIELD for p in player.eligible_positions):
                raise ValueError("Unknown position")
            all_ids.append(player.player_id)
        for name, value in asdict(team.profile).items():
            finite(value, 0, 1, name)
        evidence = team.evidence
        if evidence.category not in ("synthetic", "checkpoint"):
            raise ValueError("Unsupported evidence classification")
        if evidence.shots is not None and (type(evidence.shots) is not int or not 0 <= evidence.shots <= 200):
            raise ValueError("Invalid shot count")
        if snapshot.minute == 0 and evidence.shots not in (None, 0):
            raise ValueError("Positive shots with zero exposure")
        if evidence.quality_sum is None:
            if evidence.shots_with_quality is not None:
                raise ValueError("Quality coverage without values")
        else:
            n = evidence.shots_with_quality
            if evidence.shots is None or type(n) is not int or not 0 <= n <= evidence.shots:
                raise ValueError("Invalid quality coverage")
            finite(evidence.quality_sum, 0, n, "quality sum")
        if team.prior is not None:
            priors.append(team.prior)
        validate_plan(team, team.original_plan)
    if len(set(all_ids)) != 22:
        raise ValueError("Duplicate player across teams")
    for prior in priors:
        finite(prior.shots_per_minute, 0, config.max_rate, "prior shot rate")
        finite(prior.quality, config.min_quality, config.max_quality, "prior quality")
        if prior.category != "assumed":
            raise ValueError("No empirical priors supplied in this phase")
    controlled = next(t for t in snapshot.teams if t.team_id == snapshot.controlled_team_id)
    validate_plan(controlled, alternative)
