# Final live activation and acceptance — 6 December 2026

**CONDITIONAL GO for live plus labelled synthetic demonstrations.** Live was activated and verified in an isolated public-release profile. Production is not deployed; apply the environment below. No commit/push/deployment, numerical-engine changes, new dependencies or additional AI capabilities.

## Permission and scope

Owner confirms PitchAPI permits public display/use for XICraft's non-commercial Dream11 demonstration. Recorded as owner confirmation, **not independent legal verification**. Historical replay/actual comparisons and manual substitutions remain deferred. This does not expand external-AI processing rights: Groq remains for authorized synthetic evidence; live advice uses the labelled deterministic fallback. Existing release guards remain intact.

## Actual live results

- Discovery checked five of32candidates and reported three ongoing fixtures: Jeddah–Al Akhdoud0–1 at61′, Panathinaikos–Aris2–0 at82′, Lausanne–Sion2–2 at87′. Coverage remains partial; these are provider-reported facts, not independent certification by a second feed.
- Selected `m_0GAe0Q` (Jeddah–Al Akhdoud) passed supported clock, complete score/event reconciliation, confirmed starting lineups and reconstructed11v11/current-XI checks.
- Actual HTTP acceptance passed **both managed teams**, server-owned snapshot creation, baseline/no-change equality, tactical alternatives, normalized probabilities, comparison and fixed opposition policy. Live results are source_type=live/synthetic=false.
- Actual production Chrome journey passed: direct live match page, accurate provider team labels, both selectable teams, snapshot, diagnosis, formation3-4-3→4-3-3, width change, simulation/comparison and explanation. Browser used an ignored local same-origin transport proxy to the unchanged release-profile API; no fabricated/intercepted match response and no CORS guard removal.
- Provider refresh advanced61′/elapsed3674→62′/elapsed3731. Two61′snapshots and the later62′snapshot remained equal to their original stored content after further acquisition. One local comparison initially misread UTF-8 browser output using Windows encoding; explicit UTF-8 decoding corrected the harness, not application code.
- Diagnosis/explanation returned deterministic/fallback=true, reason `external_processing_restricted`. No live content was sent to Groq. Prior successful synthetic Groq evidence is reused; no new Groq requests.
- Freshness, unsupported clocks/formations, incomplete lineups, reduced-player states and source inconsistencies still block control with readable states. Those failure conditions and no-live/disabled/quota handling passed existing controlled tests/browser cases; the selected real fixture was eligible. No assertion that every discovered fixture is controllable.

## Requests, limits and practicality

Owner explicitly approved8diagnostic calls beyond28used, new cumulative cap36. **8consumed,0transport failures,0retries; diagnostic remaining0.** One date inventory +five live documents used6calls; two later selected-match fetches used2. Repeated discovery hit cache without extra upstream requests. The last account headers reported quota_limit15000/remaining14883; those are provider-reported account figures, not permission to consume more.

Production allowance stays **30attempts/process**, including retries. The stopped acceptance client used8/30; diagnostic cap prevented spending its nominal22remaining without new approval. A fresh production process begins with30. With up to6calls/cold discovery, this is at most five cold scans before accounting for details/snapshots: suitable only for a brief supervised demonstration, **not sustained public live traffic**. Exhaustion must leave live unavailable and synthetic demos accessible; no silent synthetic replacement. Do not raise budgets or restart-loop around them.

Existing discovery TTL45s/detail TTL15s, cache64, discovery candidate cap5, HTTP connect5s/read10s, default one retry, provider response2MB bound remain. Tests used0retries to conserve the diagnostic cap. Global120/client30requests per60s,1024client identities, simulation concurrency2/max10000runs,64KB/10sbody bounds remain. Exactly one backend instance/worker, no horizontal scaling/rolling overlap; launcher disables untrusted forwarded headers, limits concurrency32/backlog64/keepalive5s. Behind a proxy, callers conservatively share its bucket. Caches, registries and process budgets reset on restart.

## Regression verification

| Executed check | Result |
|---|---|
| Backend `python -B scripts/run_tests.py` |238passed,zero skips,55.626s. |
| Frontend `npm test --prefix frontend` |133passed/15files,zero skips,10.78s. |
| Actual offline HTTP integration |16passed/4files,11.94s. |
| Existing offline browser suite |13/13PASS, including desktop/mobile/tablet/reset/keyboard/429/provider failure and live/synthetic isolation. |
| Genuine live HTTP + browser |PASS as described above, separate from offline regressions. |
| Public-mode production build / TypeScript |PASS,compile9.9s/types12.0s/7pages1008ms. |
| Lint / final TypeScript / diff whitespace |PASS after adding generated `.next-*/**` output directories to the existing ESLint ignore. Initial lint failure was generated build output, not application errors. This was the only source correction, announced before editing. |

Live acquisition was stopped before offline regressions; they made no additional provider calls. Existing provider429/budget/cache/timeout tests verify graceful failure without intentionally exhausting the account. Historical navigation and development mock API remain disabled in public builds; substitutions remain unavailable. User services8000/3000 were not restarted.

## Current production environment

Use the roots, versions and commands in [Phase5F configuration](phase5f-report.md): backend root`.`/Python3.13.15, production requirements, `python -B scripts/start_release.py`; frontend root`frontend`/Node24.18.0/Next16.5.0, `npm ci --include=dev`, `npm run build`, and bind0.0.0.0 to hostPORT. One instance/worker only; HTTPS and exact-origin CORS required.

```dotenv
PITCHAPI_ENABLED=true
PITCHAPI_PUBLIC_USE_CONFIRMED=true
PITCHAPI_API_KEY=<server-side hosting secret>
PITCHAPI_REQUEST_LIMIT=30
PITCHAPI_DISCOVERY_TTL=45
PITCHAPI_DETAIL_TTL=15
XICRAFT_CORS_ORIGINS=https://YOUR-FRONTEND
XICRAFT_RATE_GLOBAL_PER_MINUTE=120
XICRAFT_RATE_CLIENT_PER_MINUTE=30
XICRAFT_RATE_MAX_CLIENTS=1024
XICRAFT_MAX_BODY_BYTES=65536
XICRAFT_MAX_CONCURRENT_SIMULATIONS=2
```

Launcher forces `XICRAFT_PUBLIC_RELEASE=true`; host suppliesPORT. Frontend build variables: `NEXT_PUBLIC_RELEASE_MODE=true`, `NEXT_PUBLIC_API_BASE_URL=https://YOUR-BACKEND/api/v1`. No frontend credentials. Keep test-only `XICRAFT_NEXT_DIST_DIR` unset for normal hosting. Synthetic Groq environment remains server-only `GROQ_API_KEY`, `AI_ENABLED=true`, `AI_FREE_TIER_CONFIRMED=true` for the verified unpaid project, modelopenai/gpt-oss-20b, requestlimit6,timeout10,retries0,concurrency2. Its fallback remains independent of live availability.

## Packaging and remaining conditions

Refreshed sanitized source: **`tmp/final-live-gate/deploy-source`**, with a new SHA256 manifest; previous Phase5F package preserved. Includes updated deployment notes/configuration, excludes credentials/secret.env, real historical/provider captures, original hero media/binary assets, Git history, tests, dependencies and all generated/temporary acceptance tooling. Only placeholder environment examples are allowed. Upload only this directory's contents using source/archive deployment; never upload the parent temporary directory or old Git history.

Remaining deployment prerequisites: select/configure the single-process host, secure server secrets/account spending limits, actual HTTPS domains/CORS and clean install/build. A public URL smoke (live fixture if available, demo fallback, health,429 and mobile journey) inherently follows separately authorized deployment. No successful hosted result is claimed. No live-source Groq success is claimed or required to bypass the processing boundary. CONDITIONAL GO is limited by the unchanged short-demo provider budget and supported-fixture availability.
