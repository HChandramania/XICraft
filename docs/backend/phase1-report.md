# Phase 1 implementation report

Date: 5 December 2026. Gate: **PASS for the authorized synthetic backend foundation; stop for owner review.** No Phase 2 work or public provider-data deployment is authorized by this report.

## 1. Executive summary

Implemented the production FastAPI backend around the accepted Phase 0D numerical kernel. Frozen typed snapshots/tactics, deterministic validation, conserved resources, paired simulation, analytical reference/sensitivity, reconciled effects and sampled timelines work end to end. **115 tests pass, zero skips locally: 80 unchanged feasibility tests + 35 production tests.** Exact parity is established with the retained reference. No provider/LLM calls, restricted data, frontend or deployment were introduced. Predictive validity remains unestablished.

## 2. Files created and modified

Created backend package markers; app/config.py, domain.py, catalog.py, scenarios.py, schemas.py, engine.py, service.py and api.py; exact runtime/development requirements; scripts/run_tests.py and scripts/benchmark_backend.py; tests/production/test_domain.py, test_engine.py and test_api.py; API/model documentation, this report, benchmark JSON and two generated JSON examples. Updated README.md, TRD.md and PROGRESS.md. Earlier staged work, .env.example and all existing research files/tests/results remain preserved.

## 3. Final backend repository structure

```text
backend/
  __init__.py
  requirements.txt
  requirements-dev.txt
  app/
    __init__.py
    api.py          # HTTP, body/concurrency limits, error contracts
    catalog.py      # formation layout and actual compatibility rules
    config.py       # frozen model selection and environment limits
    domain.py       # immutable production snapshot/tactical contracts
    engine.py       # provider-independent approved-kernel boundary
    scenarios.py    # fictional development resources
    schemas.py     # request/result/explanation contracts
    service.py     # orchestration and presentation-ready results
scripts/
  feasibility/simulation/  # unchanged canonical numerical kernel
  run_tests.py
  benchmark_backend.py
tests/production/
  test_domain.py
  test_engine.py
  test_api.py
docs/backend/
  api-reference.md
  model-configuration.md
  phase1-report.md
  phase1-benchmarks.json
  examples/simulation-request.json
  examples/simulation-response.json
```

## 4. Dependency versions

Python 3.13.15 tested. Runtime: FastAPI 0.141.1, Pydantic 2.13.5, pydantic-core 2.46.5, Uvicorn 0.35.0, Starlette 1.6.0, AnyIO 4.16.0, annotated-doc 0.0.5, annotated-types 0.8.0, typing-extensions 4.16.0, typing-inspection 0.4.4, click 8.5.0, h11 0.16.0, idna 3.21 and Windows colorama 0.4.6. Development adds HTTPX 0.28.1, httpcore 1.0.9 and certifi 2026.11.20. All are exact pins in the two requirements files; one pip/venv workflow, no NumPy or other numerical dependency. Installation into a fresh isolated .venv succeeded; pip check reports no broken requirements.

Starlette's supported HTTPX TestClient path emits a deprecation warning. Tests still pass with the exact pins. This warning is disclosed rather than hidden or addressed with an unrelated dependency upgrade.

## 5. Production domain models

MatchState freezes identity/schema, synthetic source/provider, competition/status/period/minute/horizon, score, two teams, timezone-aware optional timestamps, provenance, missingness and assumptions. TeamState owns eleven players, original plan, separate starting/current formation, checkpoint evidence and synthetic/assumed profile. PlayerState carries identity/name/role/eligibility/provenance, with no fabricated ability scores. TacticalConfig contains formation, eleven unique assignments, six controls and compatible instructions. OppositionProfile freezes the rival plan/features/provenance. Server-owned SimulationConfig selects version/seed/runs/numerical parameters/coefficients/sensitivity/clock. SimulationResult and ExplanationPayload validate output schemas. Recursive snapshot/opposition immutability uses frozen models and tuple collections.

Full source authority is intentionally synthetic-only in Phase 1. Optional verified player attributes are not accepted because this model has no verified player-attribute source or numerical use. Current formations cannot be labeled verified. Inherited wildcard provenance explicitly labels all synthetic child fields; explicit entries can name individual fields.

## 6. Model configuration and version

Production `xicraft-experimental-v1`, numerical/RNG `synthetic-shot-0d.1`, allocation `role-budget-0d.1`, sensitivity `one-at-a-time-plus-joint-25pct-0d.1`. Seed 20261205/2000 runs default; 1–10000 runs and uint64 seeds accepted. Coefficients/priors/clock policy are server-owned. [Configuration documentation](model-configuration.md) maps every material parameter to its unchanged canonical source and assumption status.

## 7. Feasibility logic promoted

The existing dataclass contracts, shrinkage estimator, candidate allocation/rules, bounded signed modifier application, paired shot sampler, analytical Poisson reference, evidence warnings, 27-case sensitivity and explanation binding are reused in place. The production wrapper always selects the hardened candidate explicitly. Research scripts/results remain unchanged; no duplicate mathematical implementation was created. Packaging must include the shared kernel directory.

## 8. Mathematical parity findings and deviations

Exact equality tests include the original S02 numerical snapshot and complete reference result/sensitivity; tests cover all five formations with player instructions, adapted fixture inputs and either side. Seed streams, floating-point operation order, equations and coefficients are unchanged. An initial test found integer-to-float coercion altered canonical hashes even though numerical values matched; preserving both numeric representations fixed the root cause. No reference test was changed.

Intentional differences are API contracts, production version alias (RNG namespace retained), server resource cap of 10000 versus research 100000, explicit synthetic authority, full-context hash plus numerical projection hash, typed explanation and running-score metadata. S04 moves the authored fictional scenario to minute 65, with identical kernel parity tested at that new input. No material model change, coefficient tuning, new formation/instruction or unapproved architecture decision occurred.

## 9. Tactical validation behavior

Reject unknown controlled team, unknown/duplicate players, duplicate/missing slots, incompatible role/instruction, multiple instructions, nonfinite/out-of-range/boolean numerics, invalid score/horizon/status, unsupported periods and non-11v11 states. Missing statistics remain distinct from zero. Validate-only does not simulate. Opposition policy stays fixed while both teams' numerical opportunity/quality can respond to the alternative.

Five formations: 4-3-3, 4-2-3-1, 4-4-2, 3-4-3, 3-5-2. Six continuous controls: mentality, pressing, line, width, tempo, directness; catalogue suggests 0/.5/1 display choices without changing the candidate's input range. Instructions: hold_position (neutral), support_attack, get_forward, stay_wide, move_inside, gated by the kernel's role constraints. Coordinates are layout metadata only.

## 10. API inventory

GET /health; GET /api/v1/catalog/tactics; GET /api/v1/demo/scenarios; GET /api/v1/demo/scenarios/{scenario_id}; POST /api/v1/simulations/validate; POST /api/v1/simulations. OpenAPI at /openapi.json and interactive docs at /docs. See [API reference](api-reference.md) for request/error semantics. Both scenario summaries are synthetic and either side is selectable.

## 11. Actual synthetic API request

The complete executed request is [simulation-request.json](examples/simulation-request.json): S02 immutable halftime snapshot, Aster controlled, unchanged formation/assignments with width .5→1, seed 20261205 and 2000 runs. The API reference provides the tested PowerShell construction from GET scenario output, using `ConvertTo-Json -Compress` to stay within the body cap. The benchmark executed this flow against a real loopback Uvicorn server, not a mocked endpoint. A separate command-line Uvicorn/PowerShell smoke confirmed it; the first uncompressed PowerShell attempt correctly returned413 and the documented compressed request resolves that formatting overhead.

## 12. Actual synthetic API response

[Full response JSON](examples/simulation-response.json) includes both branches, parameter estimates, score distributions, run-0 timelines, fixed opposition, quality/provenance, hashes, ledger, sensitivity and explanation. Context: Aster/Birch, initial 0–1, minute45, remaining45. Both sampled branches returned win .064, draw .207, loss .729 and sampled delta 0pp. That sampled equality does not imply the tactical parameters or analytical probabilities are equal. The analytical win delta is −0.0436974721pp, too small to change outcomes in this particular 2000-run sample. No more favorable seed was chosen.

## 13. Tactical effect ledger example

S02 has one activated C01 entry: Aster/log_rate original term .24480000000000002, alternative .24120000000000003, signed contribution −.003599999999999992. Trigger details show the actual width, conserved own resources and fixed rival profile. Explanation: conserved central/wide/box resources face the fixed block; cover protects rival quality. Status: uncalibrated modelling hypothesis. Tests reconcile transformed contributions and native clipping with actual rate/quality calculations. BOUND and PARAMETER_BOUND remain separate safety effects.

## 14. Sensitivity example

S02 nominal analytical win delta −.0436974720883pp; tested range [−.0545829255581, −.0327964712794]pp, crosses_zero=false, direction_stable=true, classification “directionally stable across tested assumptions.” Nominal +24 single-coefficient +2 joint cases=27. These are engineering perturbations, not calibrated confidence/prediction intervals. Missing/partial evidence overrides interpretation to insufficient evidence. The failed positive-width-against-narrow hypothesis remains explicitly tested.

## 15. AI explanation example

The response's explanation-v1 payload contains context, assumed profile attributes, typed tactical diff, effect-0 referencing C01's computed −.0036 log-rate contribution, sampled delta 0pp, analytical delta −.043697pp, expected shots/goals, sensitivity and limitations. The existing kernel binding verifies snapshot/config/coefficient/implementation/plan correspondence before constructing the typed production payload. No raw provider records, future result or AI call is included. Phase 4 must implement actual model calls, evidence/semantic validation, allowed-edit checks and confirmation.

## 16. Actual tests and commands

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt
.venv/Scripts/python.exe -m pip check
.venv/Scripts/python.exe -B scripts/run_tests.py
.venv/Scripts/python.exe -B scripts/benchmark_backend.py
```

Fresh install succeeded; pip check: “No broken requirements found.” Final full suite: **Ran 115 tests in 5.716s; OK; zero skips**. First combined run found three failures: numeric canonicalization; untyped provenance tuple/list JSON roundtrip; Windows asyncio socketpair creation intercepted by the network-denial test. Fixed the numeric contract, typed provenance and started TestClient's portal before denying all connects/DNS during the synthetic request flow. All production tests and the complete suite then passed. Prior 80 tests are unchanged. No results are inferred from skipped tests.

## 17. Performance benchmarks

Windows 11, CPython3.13.15; S02, seed20261205, 2000 runs; five measurements per stage after warmup. Latest retained [benchmark JSON](phase1-benchmarks.json) records medians/min/max and real-server smoke status.

| Stage | Median seconds |
|---|---|
| Request validation including JSON encoding/parsing | .000847 |
| Baseline and tactical computation | .000243 |
| Full unchanged kernel comparison | .115525 |
| Sampling with invariant preparation precomputed | .107332 |
| 27-case analytical sensitivity | .040046 |
| Response serialization | .000367 |
| Complete application service | .154032 |
| Complete loopback HTTP request/response | .118447 |

Sampling isolation includes stream initialization/summary construction and small mock-call overhead; it does not modify the reference. Each stage is timed independently; sequential host noise means the medians should not be added or treated as a speed ranking. Earlier 0D combined comparison+sensitivity was approximately .130770s. The observed differences are modest and environment-dependent; the same kernel is reused, and local latency remains well below one second. This is no hosted SLA, cold-start/load result or claim of a speedup. Compact example response: 38187 bytes. Uvicorn startup, six API capabilities, /docs and /openapi.json all returned200; both scenarios/both sides passed exact no-op smoke. Benchmark server shut down afterward.

## 18. Security and resource findings

Synthetic source/provider literals and extra-field rejection prevent clients claiming verified provider input. No arbitrary parameter override, credentials, persistence, raw data logging or outbound requests exist in this flow. Network-denial integration tests pass. Actual streamed body limit default64KiB; per-process nonblocking simulation semaphore default2; maximum10000 runs; uint64 seeds; no wildcard CORS; explicit environment origins only. Malformed requests422, unknown resources404, excess bytes413, busy capacity503, generic unexpected errors500. Errors omit submitted values, credentials and tracebacks. Public rate limits, cross-worker budgets, HTTPS/reverse proxy and trusted provider snapshots remain deployment/Phase2 work.

## 19. Git status and preservation

No add/commit/push or remote change. Existing staged eight-file index remains unchanged. Final short status retains .env.example/PROGRESS/README/TRD as AM and .gitignore/AGENTS/IDEA/PRD as A; backend/docs/scripts/tests remain untracked directories. This includes prior research work. New .venv and tmp diagnostics are ignored. Preservation checks compare all pre-existing research scripts/tests/results and staged-entry SHA-256 to the phase-start manifest. Exact verification evidence is recorded in PROGRESS.md.

## 20. Acceptance matrix

| Phase 1 criterion | Verdict / evidence |
|---|---|
| Backend starts; health/OpenAPI usable | PASS real Uvicorn loopback smoke |
| Original 80 tests preserved/passing | PASS unchanged files and full-suite run |
| New production tests passing | PASS35 new;115 total;zero local skips |
| Typed immutable domain and tactical validation | PASS domain/API tests and reference docs |
| Approved 0D mathematics and parity | PASS exact results/sensitivity/formations/instructions/both sides |
| Conserved positional resources | PASS shared allocation and conservation tests |
| Immutable fixed opposition with responsive outcomes | PASS frozen policy and interaction tests |
| Comparative simulation and normalized distributions | PASS service/API/reference tests |
| Sensitivity included/deterministic | PASS27 cases, typed range/classification |
| Actual sampled timelines | PASS original sampled events plus reconciled running scores |
| Ledger numerical reconciliation | PASS transformed/native-unit checks and retained reference tests |
| Two independently authored synthetic scenarios | PASS compact halftime and later direct-counter fixtures |
| API contracts and usable examples | PASS six capabilities, OpenAPI, generated real HTTP examples |
| No credentials/outbound provider or LLM calls | PASS integration denial test and code boundary |
| No restricted data introduced | PASS fictional fixtures; original source tests regression-only |
| Performance measured | PASS staged timings and loopback HTTP |
| Model limitations disclosed | PASS uncalibrated label, failed width hypothesis, separate sampling error/sensitivity |
| Public provider-data deployment still gated | PASS no integration/deployment, explicit retained gate |

## 21. Remaining limitations and blockers

No unresolved critical Phase1 failure. This foundation does not complete the product: live acquisition, licensed independent historical replay, trusted source normalization/freshness, real AI, UI and public deployment remain absent. Model calibration, tactical causal certainty and universal strategy balance are unestablished. Constant rates/quality, broad fictional eligibility, fixed opposition/no fatigue and unsupported cards/added time remain explicit limits. Upstream-rights uncertainty and public-data deployment gate remain documented separately from PitchAPI's established provider-level permission. Overall assignment start/deadline remains unknown.

## 22. Decisions requiring owner approval

Review this report and explicitly authorize Phase2. No new approval is needed to accept nominal coefficients: the Phase1 brief already approved0D, including the revised width hypothesis. Routine choices made under that authorization: package layout/shared-kernel reuse, production version alias, exact installed library pins, synthetic API constraints, 10000-run cap,64KiB body cap and two per-process simulations. No material unapproved mathematical or product-scope decision was made. Deployment/hosting, provider call budget, permitted replay data scope and actual remaining assignment time must be decided before their dependent work.

## 23. Recommended Phase 2 scope

After authorization: PitchAPI server-only acquisition with explicit request/cost bounds; validate supported discovery/status/clock/lineups; prefix-only normalization into trusted immutable server snapshots; field provenance/freshness/missingness; suffix-mutation leakage tests; minimal pinned licensed independent replay and isolated actual-continuation reveal. Preserve one common numerical engine and existing tests. Confirm permissions for each actual public data/payload class; do not reopen provider selection or silently substitute sources. Frontend, external AI and public deployment stay in their separately approved phases. **Stop after Phase1.**
