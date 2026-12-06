# Catalyst deployment repair — 7 December 2026

Verified at 2026-12-06 21:40 UTC (7 December IST). Owner authorized deployment repair and local behavior parity.

Frontend: https://xicraft-web-mcgnlphj.onslate.in

Backend: https://xicraft-api-50048605213.development.catalystappsail.in

## Changes and diagnosis

The frontend served HTTP 200 with curl; the earlier PowerShell 403 was client-specific. AppSail returned HTTP 503 with `Execution failed. Please check the startup command or port.` Its configured launcher already read Catalyst's port. A fresh, backend-only allowlisted source artifact with pinned Linux dependencies and an absolute build path restored health. The original uploaded artifact/startup discrepancy was not conclusively isolated because runtime logs were unavailable through the available interfaces; do not describe a specific missing module as proven.

The browser's cross-domain OPTIONS response lacked CORS headers. `frontend/next.config.ts` now supports optional `XICRAFT_API_PROXY_ORIGIN`, an exact HTTPS origin. It rewrites `/api/backend/*` to that fixed backend's `/api/v1/*`. When enabled, it explicitly embeds `NEXT_PUBLIC_API_BASE_URL=/api/backend`, overriding Slate's stale stored direct API URL. Without this setting, existing local direct API behavior is preserved. No CORS/authentication validation was removed; Catalyst's direct cross-domain OPTIONS response is not claimed repaired. The deployed application uses same-origin requests instead.

The hosted backend lacked the working local Groq credential. It is now configured server-side with the existing approved model and six-request process bound. Existing PitchAPI credentials, flags, resource limits and CORS settings were preserved. No secret was printed or committed. No numerical/UI feature logic changed.

## Deployment evidence

Project `Project-Rainfall`, ID `106355000000013027`, organization `60099313337`, India DC, Development only.

| Component | Final identifier | Remote result |
|---|---|---|
| AppSail `xicraft-api` | deployment `106355000000017008` | success; health HTTP 200 |
| Slate `xicraft-web` | deployment `40556000000005003`, build `40556000000004069` | Success; 1m35s build |

CLI commands, from the respective isolated artifact directories:

```text
catalyst deploy --only appsail:xicraft-api --dc in --org 60099313337 -p 106355000000013027 -ni
catalyst deploy --only slate:xicraft-web --dc in --org 60099313337 -p 106355000000013027 -ni
```

Some PowerShell-wrapped CLI invocations returned exit 1 while printing successful completion. Remote authenticated deployment/build status and actual HTTP/browser success, rather than that text alone, establish deployment completion. Slate upload initially only initiates a build; its final remote status was explicitly checked.

Artifacts are ignored under `tmp/catalyst-repair` and `tmp/slate-repair`. Backend preparation reused `scripts/prepare_release.py`'s allowlist, omitting frontend/docs, then installed exact `backend/requirements.txt` versions using Linux `python:3.13.15-slim` and `pip install --no-cache-dir -r backend/requirements.txt -t .`. `app-config.json` uses an absolute build path, `python3 -B scripts/start_release.py`, Python 3.13, 1024 MB and the preserved private environment. Never upload the original repository/history or local Windows dependencies. No application dependency/version upgrade was introduced.

Slate's public `.env.production` includes:

```dotenv
NEXT_PUBLIC_API_BASE_URL=/api/backend
NEXT_PUBLIC_RELEASE_MODE=true
XICRAFT_API_PROXY_ORIGIN=https://xicraft-api-50048605213.development.catalystappsail.in
```

No provider or AI keys belong in frontend configuration. Rebuild when changing these values.

## Executed verification

| Command/check | Result |
|---|---|
| Offline Linux artifact startup smoke, `tmp/linux-startup-smoke.py` | Health 200, listening in 3.576s on port 9000 |
| `.venv/Scripts/python.exe -B -m unittest discover -s tests/production -p test_release.py -q` | 6 passed, 1.550s |
| `npm.cmd run typecheck --prefix frontend` | Passed after final config change |
| `npm.cmd run lint --prefix frontend` | Passed |
| `npm.cmd test --prefix frontend -- --maxWorkers=1` | 133 passed / 15 files, 22.32s; original parallel run had one import timeout (132 passed), no assertion failure; tests/timeouts were not weakened |
| `node tmp/hosted_acceptance.mjs` | Desktop 16.801s and mobile 13.607s PASS; zero console/page errors, failed requests or HTTP errors |
| Hosted browser flow | Demo discovery, either team, backend validation, baseline/alternative no-change equality, manual width and formation edits, simulation/comparison, fixed opposition and displayed probability parity |
| Hosted AI | Two genuine Groq successes, diagnosis and trusted-result explanation; `fallback_used=false`; model `openai/gpt-oss-20b`, prompts `diagnosis-selection-v1` / `explanation-selection-v1`; only authored synthetic evidence sent |
| `tmp/hosted-parity.py` | Identical local/hosted seeded simulation JSON except `/metadata/python_version`: local 3.13.15, Catalyst 3.13.17; all numerical values and other metadata identical |
| Hosted live inventory | HTTP 200, `LIVE_MATCHES_AVAILABLE`, five fixtures; one selected detail HTTP 200, correctly ineligible due unsupported starting formation |
| `git diff --check` | Passed; existing CRLF warnings only |

Ignored evidence: `tmp/catalyst-hosted/results.json`, desktop/mobile screenshots, `parity.json`, minimized live inventory/detail JSON. No live evidence was sent to Groq. One bounded discovery and one selected detail were requested; no provider smoke-script budget was changed. New backend instances reset process-local budgets as already documented.

## Gate and limits

**PASS for deployment repair and tested synthetic desktop/mobile/local numerical parity.** Genuine hosted AI succeeded. Live connectivity works; fixture eligibility still follows the same conservative local rules. This is not verification that every live fixture is supported, nor approval to expand formations or weaken eligibility. Historical replay/substitutions remain deferred under the existing release scope. No fresh hosted deterministic-fallback failure injection, tablet, keyboard-only or idle/cold-start soak was performed in this repair; existing offline fallback/accessibility coverage is retained. No broad final-release certification is implied.

Catalyst manages Python 3.13.17 and Slate Node 22, so runtime versions are not identical to the local environment. Snapshots/results and request allowances remain process-local, and host cold starts/restarts can invalidate sessions. The same-origin proxy conservatively shares the existing backend client-rate bucket; no forwarded-IP trust was added. Provider quotas/freshness/availability and AI request bounds remain applicable. No commit, push, Git history publication, paid plan or new service was created.
