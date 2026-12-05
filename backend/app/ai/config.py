"""Server-only bounded AI settings. Disabled unless explicitly enabled."""
from dataclasses import dataclass, field
import os
from pathlib import Path


def environment(name: str, default: str = "") -> str:
    if name in os.environ:
        return os.environ[name]
    path = Path(".env")
    if path.is_file():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            key, sep, value = line.partition("=")
            if sep and key.strip() == name:
                return value.strip().strip("\"'")
    return default


@dataclass(frozen=True)
class AISettings:
    enabled: bool = False
    api_key: str = field(default="", repr=False)
    model: str = "openai/gpt-oss-20b"
    timeout: float = 15
    retries: int = 1
    cache_size: int = 64
    cache_ttl: float = 600
    result_size: int = 128
    result_ttl: float = 7200
    concurrency: int = 2
    max_input_bytes: int = 48000
    max_output_bytes: int = 16000
    max_output_tokens: int = 2048
    request_limit: int = 6
    # Free-tier entitlement cannot be inferred from possession of an API key.
    free_tier_confirmed: bool = False

    def __post_init__(self):
        if self.model not in {"openai/gpt-oss-20b", "openai/gpt-oss-120b"}:
            raise ValueError("AI model must support verified Groq strict structured output")
        if not (1 <= self.timeout <= 30 and 0 <= self.retries <= 1
                and 1 <= self.cache_size <= 256 and 1 <= self.cache_ttl <= 3600
                and 1 <= self.result_size <= 256 and 1 <= self.result_ttl <= 7200
                and 1 <= self.concurrency <= 4 and 1024 <= self.max_input_bytes <= 64000
                and 1024 <= self.max_output_bytes <= 32000 and 256 <= self.max_output_tokens <= 4096
                and 1 <= self.request_limit <= 6):
            raise ValueError("AI resource settings outside supported bounds")

    @classmethod
    def from_env(cls):
        numeric = {"timeout": ("AI_REQUEST_TIMEOUT_SECONDS", float), "retries": ("AI_RETRIES", int),
                   "cache_size": ("AI_CACHE_SIZE", int), "cache_ttl": ("AI_CACHE_TTL_SECONDS", float),
                   "result_size": ("AI_RESULT_SIZE", int), "result_ttl": ("AI_RESULT_TTL_SECONDS", float),
                   "concurrency": ("AI_MAX_CONCURRENT_REQUESTS", int),
                   "max_input_bytes": ("AI_MAX_INPUT_BYTES", int),
                   "max_output_bytes": ("AI_MAX_OUTPUT_BYTES", int),
                   "max_output_tokens": ("AI_MAX_OUTPUT_TOKENS", int),
                   "request_limit": ("AI_REQUEST_LIMIT", int)}
        return cls(enabled=environment("AI_ENABLED", "false").lower() == "true",
                   api_key=environment("GROQ_API_KEY"),
                   model=environment("GROQ_MODEL", cls.model),
                   free_tier_confirmed=environment("AI_FREE_TIER_CONFIRMED", "false").lower() == "true",
                   **{field: cast(environment(name, str(getattr(cls, field))))
                      for field, (name, cast) in numeric.items()})
