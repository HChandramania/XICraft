"""Offline Phase 4 measurements and executed synthetic API examples; no provider traffic."""
from pathlib import Path
import json
import statistics
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from backend.app.api import create_app
from backend.app.ai.config import AISettings
from backend.app.ai.evidence import diagnosis, explanation
from backend.app.ai.grounding import validate_selection
from backend.app.ai.prompts import build_prompt
from backend.app.ai.schemas import AnalysisSelection
from backend.app.ai.service import AIService, ResultRegistry, fallback_selection
from backend.app.provider import ProviderSettings, utcnow
from backend.app.scenarios import scenario
from backend.app.schemas import SimulationRequest
from backend.app.service import run_simulation


class MockProvider:
    def generate(self, prompt, schema, timeout):
        value = json.loads(prompt)
        return json.dumps({"sections": [{"section": key, "evidence_ids": list(dict.fromkeys(
            value["required"].get(key, []) + ids))[:5]} for key, ids in value["allowed_sections"].items()]})


def measure(function, repeats=7):
    values = []
    for _ in range(repeats):
        start = time.perf_counter()
        function()
        values.append((time.perf_counter()-start)*1000)
    return {"median_ms": statistics.median(values), "min_ms": min(values), "max_ms": max(values), "n": repeats}


def main():
    settings = AISettings()
    demo = scenario("S02")
    request = SimulationRequest(snapshot=demo.snapshot, controlled_team_id="Aster", alternative=demo.suggested_alternative)
    result = run_simulation(request)
    bundle = diagnosis(demo.snapshot, "Aster", external_eligible=True)
    raw = fallback_selection(bundle).model_dump_json()
    parsed = AnalysisSelection.model_validate_json(raw)
    fake_settings = AISettings(enabled=True, api_key="synthetic-test-placeholder", free_tier_confirmed=True)
    cached = AIService(fake_settings, MockProvider())
    cached.analyze(bundle)
    registry = ResultRegistry(settings)
    measurements = {
        "diagnosis_evidence": measure(lambda: diagnosis(demo.snapshot, "Aster", external_eligible=True)),
        "explanation_evidence": measure(lambda: explanation(result, "benchmark", external_eligible=True)),
        "prompt": measure(lambda: build_prompt(bundle)),
        "parse": measure(lambda: AnalysisSelection.model_validate_json(raw)),
        "grounding": measure(lambda: validate_selection(parsed, bundle)),
        "deterministic_fallback": measure(lambda: AIService(settings).analyze(bundle)),
        "mocked_provider_end_to_end": measure(lambda: AIService(fake_settings, MockProvider()).analyze(bundle)),
        "cached_analysis": measure(lambda: cached.analyze(bundle)),
        "simulation_result_retention": measure(lambda: registry.put(result)),
        "numerical_service_2000_runs": measure(lambda: run_simulation(request), repeats=5),
    }
    app = create_app(ai_settings=settings, provider_settings=ProviderSettings(enabled=False))
    examples = Path("docs/backend/examples")
    examples.mkdir(parents=True, exist_ok=True)
    with TestClient(app) as client:
        diagnose_request = {"snapshot_id": "demo:S02", "controlled_team_id": "Aster"}
        diagnosed = client.post("/api/v1/ai/diagnose", json=diagnose_request)
        diagnosed.raise_for_status()
        simulated = client.post("/api/v1/simulations", json=request.model_dump(mode="json"))
        simulated.raise_for_status()
        explain_request = {"simulation_id": simulated.headers["X-XICraft-Simulation-Id"]}
        explained = client.post("/api/v1/ai/explain", json=explain_request)
        explained.raise_for_status()
        for name, value in (("ai-diagnosis-request", diagnose_request), ("ai-diagnosis-response", diagnosed.json()),
                            ("ai-explanation-request", explain_request), ("ai-explanation-response", explained.json())):
            (examples / (name + ".json")).write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
        measurements["in_process_http_diagnosis_fallback"] = measure(lambda: client.post("/api/v1/ai/diagnose", json=diagnose_request))
        measurements["in_process_http_explanation_fallback"] = measure(lambda: client.post("/api/v1/ai/explain", json=explain_request))
    report = {"recorded_at_utc": utcnow().isoformat(), "provider_requests": 0, "external_provider_latency": None,
              "scope": "Local synthetic fixtures; mocked generation is not real LLM latency or tactical quality.",
              "measurements": measurements}
    Path("docs/backend/phase4-benchmarks.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
