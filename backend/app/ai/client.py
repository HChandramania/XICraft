"""Groq strict structured-output transport using the existing exact-pinned HTTPX stack."""
import json
import asyncio
import httpx
from .config import AISettings
from .prompts import SYSTEM


class AIProviderError(Exception):
    def __init__(self, code: str):
        self.code = code
        super().__init__(code)


def provider_schema(schema: dict) -> dict:
    """Send a structural schema; enforce all length/pattern constraints locally.

    Do not mutate Pydantic's schema. Strict decoding is not semantic grounding.
    """
    def project(value):
        if isinstance(value, dict):
            return {key: project(item) for key, item in value.items()
                    if key not in {"title", "minLength", "maxLength", "minItems", "maxItems", "pattern"}}
        if isinstance(value, list):
            return [project(item) for item in value]
        return value
    return project(schema)


class GroqClient:
    def __init__(self, settings: AISettings, *, transport=None):
        self.settings = settings
        self.transport = transport

    def generate(self, prompt: str, schema: dict, timeout: float) -> str:
        body = {"model": self.settings.model,
                "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}],
                "response_format": {"type": "json_schema", "json_schema": {
                    "name": "tactical_analysis_selection", "strict": True, "schema": provider_schema(schema)}},
                "max_completion_tokens": self.settings.max_output_tokens,
                "reasoning_effort": "low", "stream": False}
        if len(json.dumps(body).encode()) > self.settings.max_input_bytes:
            raise AIProviderError("input_too_large")
        try:
            # API handlers run in FastAPI's sync worker pool. A cancellable async HTTP
            # request enforces a total deadline, rather than resetting a read timeout per chunk.
            value = asyncio.run(self._request(body, timeout))
            if not isinstance(value, dict):
                raise AIProviderError("invalid_output")
            choices = value.get("choices", [])
            if not isinstance(choices, list) or len(choices) != 1 or not isinstance(choices[0], dict):
                raise AIProviderError("invalid_output")
            if choices[0].get("finish_reason") != "stop":
                raise AIProviderError("invalid_output")
            message = choices[0]["message"]
            if (not isinstance(message, dict) or message.get("tool_calls") or message.get("function_call")
                    or message.get("refusal") or message.get("role") != "assistant"
                    or not isinstance(message.get("content"), str) or not message["content"].strip()):
                raise AIProviderError("invalid_output")
            return message["content"]
        except (httpx.TimeoutException, TimeoutError):
            raise AIProviderError("timeout") from None
        except httpx.HTTPError:
            raise AIProviderError("provider_error") from None
        except (ValueError, KeyError, TypeError):
            raise AIProviderError("invalid_output") from None

    async def _request(self, body, timeout):
        # No SDK retries, redirects, tools, proxy environment or configurable destination.
        async with asyncio.timeout(timeout):
            async with httpx.AsyncClient(transport=self.transport, timeout=timeout, trust_env=False,
                                        follow_redirects=False) as client:
                async with client.stream("POST", "https://api.groq.com/openai/v1/chat/completions",
                                         headers={"Authorization": "Bearer " + self.settings.api_key}, json=body) as response:
                    if response.status_code == 429:
                        raise AIProviderError("rate_limited")
                    if response.status_code != 200:
                        raise AIProviderError("provider_error")
                    chunks, size = [], 0
                    async for chunk in response.aiter_bytes():
                        size += len(chunk)
                        if size > self.settings.max_output_bytes:
                            raise AIProviderError("output_too_large")
                        chunks.append(chunk)
                    return json.loads(b"".join(chunks))
