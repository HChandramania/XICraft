"""Production boundary over the single approved numerical implementation.

Keep RNG namespaces and floating point evaluation order unchanged for exact 0D parity.
No HTTP, provider acquisition or external AI code belongs here.
"""
from scripts.feasibility.simulation.baseline import estimate
from scripts.feasibility.simulation.candidate_rules import allocation
from scripts.feasibility.simulation.contracts import digest, validate
from scripts.feasibility.simulation.monte_carlo import compare
from scripts.feasibility.simulation.sensitivity import sensitivity
from scripts.feasibility.simulation.tactical_rules import apply
from .config import COEFFICIENTS, NUMERICAL_CONFIG, SimulationConfig
from .domain import MatchState, TacticalConfig


def numerical_inputs(snapshot: MatchState, controlled_team_id: str, alternative: TacticalConfig):
    frozen = snapshot.to_kernel(controlled_team_id)
    plan = alternative.to_kernel()
    validate(frozen, plan, NUMERICAL_CONFIG)
    return frozen, plan


def simulate(snapshot: MatchState, controlled_team_id: str, alternative: TacticalConfig, *, seed: int, runs: int) -> dict:
    config = SimulationConfig(seed=seed, runs=runs)
    frozen, plan = numerical_inputs(snapshot, controlled_team_id, alternative)
    return compare(frozen, plan, seed=config.seed, runs=config.runs, config=config.numerical,
                   coefficients=config.coefficients, expected_snapshot_hash=digest(frozen))


def sensitivity_report(snapshot: MatchState, controlled_team_id: str, alternative: TacticalConfig) -> dict:
    frozen, plan = numerical_inputs(snapshot, controlled_team_id, alternative)
    return sensitivity(frozen, plan, config=NUMERICAL_CONFIG, coefficients=COEFFICIENTS,
                       expected_snapshot_hash=digest(frozen))
