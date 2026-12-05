"""Catalogue from the kernel's actual role and instruction constraints."""
from typing import Literal
from pydantic import Field
from scripts.feasibility.simulation.contracts import FORMATIONS, INSTRUCTIONS
from .domain import Action, Formation, FrozenModel, Role, Tactics, Unit
from .config import MODEL_VERSION


class Slot(FrozenModel):
    slot: int
    role: Role
    eligible_player_roles: tuple[Role, ...]
    x: Unit
    y: Unit


class FormationEntry(FrozenModel):
    formation_id: Formation
    name: str
    slots: tuple[Slot, ...]


class Control(FrozenModel):
    name: str
    minimum: float = 0
    maximum: float = 1
    neutral: float = .5
    suggested_options: tuple[float, ...] = (0, .5, 1)


class InstructionConstraint(FrozenModel):
    role: Role
    actions: tuple[Action, ...]


class TacticsCatalog(FrozenModel):
    model_version: str = MODEL_VERSION
    formations: tuple[FormationEntry, ...]
    team_controls: tuple[Control, ...]
    player_instructions: tuple[InstructionConstraint, ...]
    constraints: tuple[str, ...]
    coordinate_status: Literal["UI layout metadata; not observed tracking"] = "UI layout metadata; not observed tracking"


def catalog() -> TacticsCatalog:
    formations = []
    for name, roles in FORMATIONS.items():
        # Formation digits define display rows only; numerical resources use roles.
        row_sizes = (1,) + tuple(int(n) for n in name.split("-"))
        slots = []
        index = 0
        for row, size in enumerate(row_sizes):
            for column in range(size):
                role = roles[index]
                slots.append(Slot(slot=index, role=role, eligible_player_roles=(role,),
                                  x=(column + 1) / (size + 1), y=.08 + .82 * row / (len(row_sizes) - 1)))
                index += 1
        formations.append(FormationEntry(formation_id=name, name=name, slots=tuple(slots)))
    return TacticsCatalog(formations=tuple(formations),
                         team_controls=tuple(Control(name=name) for name in Tactics.model_fields),
                         player_instructions=tuple(InstructionConstraint(role=r, actions=a) for r, a in INSTRUCTIONS.items()),
                         constraints=("Exactly eleven distinct on-pitch players and slots; one goalkeeper.",
                                      "Slot role must occur in player's eligible_positions.",
                                      "At most one compatible instruction per player.",
                                      "hold_position is the explicit neutral instruction."))
