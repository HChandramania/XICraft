"""Frozen production selection of the approved kernel; no client coefficient overrides."""
from dataclasses import dataclass
import os
from urllib.parse import urlsplit

from scripts.feasibility.simulation.candidate_rules import CandidateCoefficients
from scripts.feasibility.simulation.contracts import ModelConfig

MODEL_VERSION = "xicraft-experimental-v1"
KERNEL_VERSION = "synthetic-shot-0d.1"
NUMERICAL_CONFIG = ModelConfig()
COEFFICIENTS = CandidateCoefficients()
DEFAULT_SEED = 20261205
DEFAULT_RUNS = 2000
MAX_RUNS = 10000


@dataclass(frozen=True, slots=True)
class SimulationConfig:
    """Server-owned configuration; only seed/run count cross the API boundary."""
    seed: int = DEFAULT_SEED
    runs: int = DEFAULT_RUNS
    model_version: str = MODEL_VERSION
    numerical: ModelConfig = NUMERICAL_CONFIG
    coefficients: CandidateCoefficients = COEFFICIENTS
    sensitivity_version: str = "one-at-a-time-plus-joint-25pct-0d.1"
    regulation_policy: str = "90 minutes; stoppage time omitted"

    def __post_init__(self):
        if type(self.seed) is not int or not 0 <= self.seed < 2**64:
            raise ValueError("Seed must be an unsigned 64-bit integer")
        if type(self.runs) is not int or not 1 <= self.runs <= MAX_RUNS:
            raise ValueError(f"Run count must be between 1 and {MAX_RUNS}")
        if (self.model_version != MODEL_VERSION or self.numerical != NUMERICAL_CONFIG
                or self.coefficients != COEFFICIENTS
                or self.sensitivity_version != "one-at-a-time-plus-joint-25pct-0d.1"
                or self.regulation_policy != "90 minutes; stoppage time omitted"):
            raise ValueError("Unsupported model configuration; coefficients are frozen")


@dataclass(frozen=True)
class Settings:
    max_body_bytes: int = 65536
    max_concurrent_simulations: int = 2
    cors_origins: tuple[str, ...] = ()
    public_release: bool = False
    rate_global_per_minute: int = 300
    rate_client_per_minute: int = 120
    rate_max_clients: int = 1024

    def __post_init__(self):
        if not 1024 <= self.max_body_bytes <= 1048576:
            raise ValueError("Body limit must be between 1024 and 1048576 bytes")
        if not 1 <= self.max_concurrent_simulations <= 8:
            raise ValueError("Concurrency limit must be between 1 and 8")
        if not (1 <= self.rate_client_per_minute <= self.rate_global_per_minute <= 10000 and 1 <= self.rate_max_clients <= 10000):
            raise ValueError("Rate limits outside supported bounds")
        if any(origin == "*" or not origin.startswith(("http://", "https://")) for origin in self.cors_origins):
            raise ValueError("CORS requires explicit HTTP origins")
        for origin in self.cors_origins:
            parsed = urlsplit(origin)
            if not parsed.netloc or parsed.path or parsed.query or parsed.fragment or parsed.username or parsed.password:
                raise ValueError("CORS requires origins without paths or credentials")
            if self.public_release and parsed.scheme != 'https':
                raise ValueError("Public release CORS requires HTTPS")

    @classmethod
    def from_env(cls):
        return cls(public_release=os.getenv("XICRAFT_PUBLIC_RELEASE", "false").lower() == "true",
                   rate_global_per_minute=int(os.getenv("XICRAFT_RATE_GLOBAL_PER_MINUTE", "300")),
                   rate_client_per_minute=int(os.getenv("XICRAFT_RATE_CLIENT_PER_MINUTE", "120")),
                   rate_max_clients=int(os.getenv("XICRAFT_RATE_MAX_CLIENTS", "1024")),
                   max_body_bytes=int(os.getenv("XICRAFT_MAX_BODY_BYTES", "65536")),
                   max_concurrent_simulations=int(os.getenv("XICRAFT_MAX_CONCURRENT_SIMULATIONS", "2")),
                   cors_origins=tuple(s.strip() for s in os.getenv("XICRAFT_CORS_ORIGINS", "").split(",") if s.strip()))
