# Phase 1 backend API

## Owner-requested formation extension - 6 December 2026

The supported catalogue now includes **3-4-2-1**, alongside4-3-3,4-2-3-1,4-4-2,3-4-3 and3-5-2. Role order: GK; CB/CB/CB; WB/CM/CM/WB; AM/AM; ST. Slot layout remains presentation metadata; role allocation, coefficients, RNG and all existing formation definitions are unchanged. Backend schemas and frontend types/decoders are updated together; unknown shapes still reject. The frontend also accepts the complete previous five-template catalogue during backend restart rollout, while rejecting incomplete/unknown catalogues. See [extension report](formation-extension.md).

The running user backend was intentionally left unchanged at the owner's request; restart it to load the new catalogue. Original shape/current shape distinctions and source freshness/lineup/event-order validation remain mandatory. Adding this formation does not make every provider fixture eligible.


## Phase 5E runtime acceptance note - 6 December 2026

Backend contracts, engine and dependencies remain unchanged. Actual Uvicorn/Chrome tests verify health, exact-origin CORS/exposed simulation header, immutable baseline/alternative and advisory references, strict inputs and body/run limits. A separate empty-replay Uvicorn process confirms clean checkouts expose no real replay unless a validated permitted bundle is installed. No reveal/observed-event endpoint was invented. See [Phase5E report](../integration/phase5e-report.md).

Configuration distinction verified: provider controls, replay directory, simulation and CORS settings read process environment; only the PitchAPI key additionally reads ignored root `.env`. All AI settings support the existing root `.env` reader, with process values taking precedence. `.env.example` is a template, not a general dotenv loader. Public controls remain a release prerequisite.


Synthetic development only. All probabilities are hypothetical and uncalibrated. A submitted snapshot is client-controlled context, never provider-verified live or historical information. No provider/LLM credentials, external requests, persistence or authentication are used.

## Setup and startup

Run from the repository root with Python 3.13 (tested 3.13.15):

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt
.venv/Scripts/python.exe -m pip check
.venv/Scripts/python.exe -B scripts/run_tests.py
.venv/Scripts/python.exe -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8000
```

For runtime only, install backend/requirements.txt instead. POSIX uses `.venv/bin/python`. The application imports the retained `scripts.feasibility.simulation` kernel directly; preserve that directory when packaging. This intentionally avoids a duplicate numerical implementation. No automatic acquisition, package install or experiments run at startup.

`/docs` provides interactive OpenAPI documentation; `/openapi.json` provides the generated schemas. The benchmark started a real local Uvicorn listener and verified these routes plus all six API capabilities.

## Endpoints

| Method | Path | Result |
|---|---|---|
| GET | /health | Application/model version, health and synthetic mode |
| GET | /api/v1/catalog/tactics | Six formations, slot indices/roles/coordinates, six controls, role/action constraints |
| GET | /api/v1/demo/scenarios | Two fictional scenario summaries |
| GET | /api/v1/demo/scenarios/{scenario_id} | Immutable synthetic MatchState, both original plans and suggested alternative |
| POST | /api/v1/simulations/validate | Deterministic tactical validity, structured errors and warnings; no simulation |
| POST | /api/v1/simulations | Complete baseline/alternative result, ledger, sensitivity, timeline and explanation |

Scenario IDs: `S02` (halftime 0–1 against a compact block), `S04` (minute 65 against direct counters). Both use fictional Aster/Birch teams and players. S04 explicitly adapts the original halftime research scenario to a later checkpoint, retaining fictional statistics as authored assumptions. These resources are not licensed real-match replay bundles.

## Actual synthetic request

With the server running:

```powershell
$demo = Invoke-RestMethod http://127.0.0.1:8000/api/v1/demo/scenarios/S02
$simulationBody = @{
    snapshot = $demo.snapshot
    controlled_team_id = $demo.suggested_controlled_team_id
    alternative = $demo.suggested_alternative
    seed = 20261205
    runs = 2000
} | ConvertTo-Json -Depth 40 -Compress
Invoke-RestMethod http://127.0.0.1:8000/api/v1/simulations -Method Post -ContentType 'application/json' -Body $simulationBody
```

The same HTTP flow was executed by [benchmark_backend.py](../../scripts/benchmark_backend.py). Full actual request and response: [request JSON](examples/simulation-request.json), [response JSON](examples/simulation-response.json). To validate first, omit `seed` and `runs` and post the other three fields to `/api/v1/simulations/validate`.

The baseline always comes from the snapshot's original plan; there is no separate baseline override. Either participating team can be controlled. Alternative assignments/instructions must reference that team's current on-pitch players. There are no client coefficient, prior, horizon-policy, opposition or model-configuration override fields. Extra fields are rejected. In synthetic mode clients may author a new fictional snapshot, but its hash does not certify source truth.

## Request validation and errors

All models reject unknown fields, nonfinite numbers, boolean numerics, incompatible roles/instructions, invalid clocks and unsupported player counts/periods. Every team has exactly eleven distinct players, one goalkeeper slot and one assignment per player. Team scores reconcile to the snapshot score. Only `1H` before minute 45, `HT` at 45 and `2H` from 45 to 90 are supported; remaining duration equals 90 minus intervention minute. Positive shots at zero elapsed exposure are rejected. Extra time, dismissals and added time are unsupported.

`shots=null` is unavailable; `shots=0` is observed synthetic zero. Quality sums require an explicit reconciled coverage count. Null current formation remains unknown, independently of starting formation. A supplied current formation must be labeled assumed; verified provider claims are rejected. Field provenance supports inherited synthetic wildcard entries and explicit field overrides; no individual ability scores exist.

Validly shaped but incompatible tactics at `/validate` return HTTP 200 with `valid=false`, `errors` and `warnings`. Malformed contracts return HTTP 422. Incompatible tactics at `/simulations` return 422. Unknown scenarios return 404, excess body bytes 413 and busy simulation capacity 503. Unexpected failures return a generic 500 without tracebacks or request values. Error envelope:

```json
{"error":{"code":"invalid_tactics","message":"Controlled team must participate in the match","details":[]}}
```

## Result semantics

`baseline` is no tactical change; `alternative` applies only the controlled team's submitted plan. Both branches share paired random streams. Win/draw/loss uses the controlled team's perspective. Scoreline keys and running scores use `team_order`, independent of controlled side. Existing goals are never removed. Parameters separate expected remaining shots/goals, expected final goals, sampled means and sampled final score.

`representative_run_index=0` is an actual sampled run, with all its shots, quality, goal flags, running score and final score; it is not selected for entertainment. There is no fabricated player attribution.

`rule_ledger` gives original/alternative transformed terms, signed numerical contribution, trigger, affected team/component and assumption label. C01–C05 are tactical hypotheses. BOUND corrects signed transformed aggregation; PARAMETER_BOUND corrects final native units. Sum contributions only within a given team/component. Do not add log-rate and probability units together.

`probability_delta_pp` is the sampled difference in percentage points. `paired_delta_mc_se_pp` measures Monte Carlo error only. `sensitivity.nominal_delta_pp` is analytical, and its 27 tested coefficient perturbations describe modelling assumptions, not confidence intervals. A stable sign is not calibrated predictive certainty. Missing/partial statistical evidence yields `insufficient evidence`.

The generated S02 response deliberately retains a sampled win delta of 0.0pp while its analytical delta is about −0.043697pp. A small model effect can be invisible in 2,000 sampled runs. No coefficients or seeds were selected to make a dramatic improvement.

The explanation payload supplies typed context, synthetic/assumed profile attributes, tactical differences, evidence IDs, computed numbers, missingness and limitations. It is constructed locally from bound results; a later AI adapter still needs semantic validation and edit confirmation. No AI success is claimed in Phase 1.

## Versions, reproducibility and limits

Production model `xicraft-experimental-v1`; kernel/RNG namespace `synthetic-shot-0d.1`; allocation `role-budget-0d.1`; sensitivity `one-at-a-time-plus-joint-25pct-0d.1`. Keeping the RNG namespace preserves exact Phase 0D seeded output. Production and kernel snapshot hashes are distinct: the first binds the full typed context, the second the numerical projection. Result metadata records configuration/coefficient/kernel/adapter hashes, Python version and RNG. Integral JSON numbers retain their representation so canonical numerical hashes match the research reference.

Default seed 20261205, default 2,000 runs, supported 1–10,000 runs, unsigned 64-bit seed. Only the fixed model version is accepted. Mathematical assumptions remain the unchanged [hardened methodology](../feasibility/simulation-methodology.md): shrinkage priors, conserved resources, bounded signed effects and independent shot-Poisson/Bernoulli continuation. The earlier positive-width hypothesis fails and remains tested. See [model configuration](model-configuration.md).

Environment configuration is read once at application creation:

| Variable | Default | Allowed values |
|---|---|---|
| XICRAFT_MAX_BODY_BYTES | 65536 | Integer 1024–1048576; actual streamed bytes checked before JSON parsing |
| XICRAFT_MAX_CONCURRENT_SIMULATIONS | 2 | Integer 1–8 per process; excess requests receive 503 |
| XICRAFT_CORS_ORIGINS | empty | Comma-separated explicit HTTP(S) origins; wildcard rejected |

No `.env` file is loaded. No request payloads are persisted or logged by the application. HTTPX exists only in development requirements. The pinned Starlette TestClient currently warns that its HTTPX path is deprecated; the tested version still supports it. No dependency upgrade was introduced solely to suppress that warning.

Public rate limiting, worker-wide resource budgets, reverse proxy/HTTPS, trusted server-side provider snapshot creation, provider integration and public deployment remain later gates. Uncalibrated probability output is not betting advice or a demonstrated forecast.


## Phase 2: trusted match and snapshot API

The original synthetic request shape remains accepted, explicitly unverified. Provider facts can only be simulated through server-owned snapshot references. API version0.2.0; numerical version unchanged. No public deployment is approved.

| Method/path | Behavior |
|---|---|
| GET /api/v1/matches/live | On-demand bounded discovery; status, fixtures, provider availability, partial coverage, acquisition/cache/source freshness |
| GET /api/v1/matches/live/{match_id} | Single-document normalized context; eligible flag or explicit reason/code; no raw payload |
| POST /api/v1/matches/live/{match_id}/snapshot | Empty JSON object; immutable server snapshot or eligibility error |
| GET /api/v1/matches/historical | Local validated inventory, quarantined-bundle errors and synthetic fallback link |
| GET /api/v1/matches/historical/{scenario_id} | Local checkpoint; never calls provider |
| POST /api/v1/matches/historical/{scenario_id}/snapshot | Empty JSON object; local checkpoint to server snapshot |
| GET /api/v1/snapshots/{snapshot_id} | Stored immutable checkpoint, context, creation/expiry times, SHA256 and normalizer version |
| POST /api/v1/simulations/validate | Original synthetic validation or snapshot reference/tactics |
| POST /api/v1/simulations | Original synthetic simulation or snapshot reference/tactics |

Snapshot request shape (both simulation endpoints; seed/runs optional):

```json
{
  "snapshot_id": "server-returned-id",
  "controlled_team_id": "participating-team-id",
  "alternative": {"formation":"4-4-2", "assignments":[], "tactics":{}, "instructions":[]},
  "seed": 20261205,
  "runs": 2000
}
```

The empty assignments above are shape notation, not a valid request: use eleven returned original assignments or validated compatible edits. Unknown fields are rejected. Match minute, score, evidence, player sets, opposition, provenance and source classification cannot be supplied alongside a snapshot reference. Runs1–10000/uint64 seed/body64KiB/concurrent simulations2 limits remain. Provider result has `synthetic:false`, `source_type:live|historical`, `snapshot_authority:server-owned provider checkpoint`. Engine probabilities are uncalibrated hypothetical outputs, not live predictions.

Executed local PowerShell replay flow (requires prepared ignored bundle):

```powershell
$base = 'http://127.0.0.1:8000'
$snapshot = Invoke-RestMethod -Method Post -Uri "$base/api/v1/matches/historical/universitario-huancayo-ht/snapshot" -ContentType 'application/json' -Body '{}'
$team = $snapshot.checkpoint.teams[1]
$body = @{ snapshot_id=$snapshot.snapshot_id; controlled_team_id=$team.team_id; alternative=$team.original_plan; seed=20261205; runs=2000 } | ConvertTo-Json -Depth 40 -Compress
Invoke-RestMethod -Method Post -Uri "$base/api/v1/simulations" -ContentType 'application/json' -Body $body
```

The equivalent HTTP requests were executed by scripts/benchmark_phase2.py against real loopback Uvicorn; the PowerShell snippet itself is supplied for convenience, not separately claimed as executed. Full actual provider-derived [snapshot response](../../data/unapproved/phase2-examples/snapshot-response.json), [simulation request](../../data/unapproved/phase2-examples/simulation-request.json) and [simulation response](../../data/unapproved/phase2-examples/simulation-response.json) are local-only ignored artifacts; links are unavailable in a clean checkout. No restricted full provider example is copied into versioned docs.

Live discovery has no documented dedicated list route: it uses date/all to select at most five candidates, then confirms `live:true` and ongoing status via each live endpoint. It never trusts date/played as an ongoing-match inventory. `partial:true` is always explicit; `NO_LIVE_MATCHES_VERIFIED` is HTTP200, not proof of no live matches. Cache/stale/source-age/retrieval are separate. Stale discovery fallback is labelled; details with provider-stale or unknown freshness cannot create snapshots. Confirmed starting formation is distinct from unknown current formation. Neutral tactics, team profiles, role eligibility and substitute slot inheritance are modelling assumptions. Unsupported catalogue shapes, non11v11, missing essential fields or ambiguous player changes disable intervention.

Stable new error codes: `PROVIDER_UNAVAILABLE`, `PROVIDER_AUTHENTICATION_FAILED`, `PROVIDER_RATE_LIMITED`, `PROVIDER_INVALID_RESPONSE`, `MATCH_NOT_FOUND`, `MATCH_NOT_ELIGIBLE`, `LINEUP_UNAVAILABLE`, `UNSUPPORTED_PLAYER_COUNT`, `UNSUPPORTED_MATCH_PERIOD`, `MATCH_CONTEXT_INCONSISTENT`, `SNAPSHOT_NOT_FOUND`, `SNAPSHOT_EXPIRED`, `HISTORICAL_BUNDLE_INVALID`/`HISTORICAL_BUNDLE_UNAVAILABLE` (inventory diagnostics). Provider discovery failures return HTTP200 availability states so an empty/error UX can still offer replay. Direct acquisition errors use503 (or429/404), ineligible context GET returns200 with reason; snapshot creation for ineligible context returns422. Existing `invalid_request`, `invalid_tactics`, `simulation_busy` error names remain. Expired snapshots410, absent/evicted404. Error envelope stays `{error:{code,message,details}}`; no raw provider error or stack trace.

Settings: `PITCHAPI_API_KEY` (environment takes precedence over ignored .env), `PITCHAPI_ENABLED`, `PITCHAPI_BASE_URL` (HTTPS/no userinfo/redirects), `PITCHAPI_REQUEST_LIMIT`<=30, `PITCHAPI_DISCOVERY_TTL` default45, `PITCHAPI_DETAIL_TTL` default15, `XICRAFT_SNAPSHOT_SIZE` default128, `XICRAFT_SNAPSHOT_TTL` default7200, `XICRAFT_REPLAY_DIRECTORY` defaultdata/unapproved/phase2. Optional numeric/enable settings use process environment; .env loading is limited to the API key. Cache64 provider entries and one discovery entry; one worker required. No credentials: live availability failure, historical/synthetic still usable. Local bundle load occurs at startup; restart after offline preparation. No polling or persistent/distributed store.


## Phase 4: read-only advisory analysis

See [AI API reference](ai-api-reference.md) and [frontend handoff](../frontend/ai-integration-handoff.md). Added GET `/api/v1/ai/status`, POST `/api/v1/ai/diagnose` and POST `/api/v1/ai/explain`. Tactical review is P1 deferred; natural-language configuration is P2. No AI mutations or automatic simulation. Existing simulation JSON is unchanged; retain its additive `X-XICraft-Simulation-Id` response header for explanations. Results are server-retained, bounded and process-local. Provider-backed evidence returns explicitly labelled local deterministic summaries pending external-processing permission. AI is disabled by default and never blocks manual simulation. Numerical model/version remains unchanged.

## Phase 5C frontend consumer notes — 6 December 2026

No backend contract changed. Baseline/alternative are returned atomically by the existing POST; no branch CRUD or GET-result route exists. The frontend retains completed JSON and the exposed simulation reference in bounded browser-session state; local comparison IDs are not backend references. See the [Phase5C report](../integration/phase5c-report.md).

Preserve two version namespaces: root `model_version=xicraft-experimental-v1`, sensitivity `model_version=synthetic-shot-0d.1` (kernel). Preserve distinct hashes: the registry's `content_hash` uses `ensure_ascii=False`; simulation `snapshot_hash` uses escaped JSON text. Unicode-bearing names can make them differ for the same checkpoint. The numerical projection hash is a third, separately labeled field. Clients should bind IDs, full submitted context and original/alternative/opposition plans; direct equality of these different digests is not a valid compatibility check.

The current UI uses seed20261205/runs2000; its typed helper accepts only nonnegative JavaScript-safe integer seeds and1–10000 integer runs to avoid silent uint64 rounding. The backend's full uint64 contract is unchanged. No client coefficients, baseline override, manual bench substitution, actual historical reveal or AI execution were added. Missing reference header does not invalidate the returned numerical JSON but prevents a later trusted explanation request.

## Discovery clocks versus intervention clocks - 6 December 2026

The live inventory can report source periods/minutes outside supported intervention (for example ET2/minute92). Frontend discovery must distinguish a structurally valid reported fixture from a valid regulation-only MatchState: display its reported minute with an unavailable reason, rather than reject the whole response or clamp it to90. Only detailed validated checkpoints can enter simulation. Backend normalizer/domain semantics, extra-time rejection and chronological/freshness guards are unchanged. See [consumer regression](../frontend/live-list-clock-fix.md).


### Read-only live overview (6 December 2026)

Ineligible live detail contexts may include `overview`: two teams (`team_id`, `name`, `starting_players` with `player_id`/`name`), reported `score`, `minute`, and `clock_display`. Player lists are confirmed starting lists, never reconstructed current XI. Invalid essential display fields yield null; invalid player lists yield an empty list. All facts inherit provider freshness/consistency warnings. This optional projection is display-only and never authorizes snapshots. See [behavior and validation](../frontend/live-read-only-overview.md).


### Reported live statistics (6 December 2026)

Live detail contexts may include `reported_stats`: `possession`, `shots`, `shots_on_target`, `xg`, each with nullable numeric `home`/`away`. These are independently validated display values from the same reported whole-match document, available in eligible and ineligible contexts after match identity verification. They do not change checkpoint evidence or authorize simulations. Provider freshness warnings apply. See [mapping, bounds and tests](../frontend/live-reported-statistics.md).
