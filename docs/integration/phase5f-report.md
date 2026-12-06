# Phase 5F — rapid release preparation

6 December 2026. **CONDITIONAL GO for the live-plus-synthetic release**, subject to the hosting prerequisites below. No commit, push or deployment authorized/performed.

## Scope and changes

Owner froze the release around manual formation/role/team tactics, baseline versus alternative simulation/comparison, Groq diagnosis/explanation and deterministic fallback. Owner separately approved deferring substitutions because the existing numerical model requires the checkpoint XI. Real historical replay/reveal, three-way actual comparisons, extra observed-event contracts and extra AI capabilities are deferred; implementations remain preserved.

Public-mode backend blocks historical resources and uncleared live acquisition. Public frontend omits historical navigation and disables the development mock API. The live tab shows authorized provider-reported fixtures when available, otherwise explains unavailable states and offers labelled synthetic demos. The owner subsequently confirmed public PitchAPI use for this non-commercial demonstration. The current live acceptance and activation configuration in [final-live-acceptance.md](final-live-acceptance.md) supersede the initial synthetic-only restriction. This is owner confirmation, not independent legal verification.

Added global/per-client fixed-window limits on simulation/validation, AI calls and live acquisition routes; bounded client table fails closed; actual ASGI client address is used, never arbitrary forwarding headers. HTTP429 returns a cooldown message and Retry-After, exposed through CORS. Body reads now have a ten-second total deadline. CORS validates exact origins and requires HTTPS in public mode. Existing 64KB payload, 10,000-run bound, simulation semaphore, bounded registries/caches, Groq total deadlines/retries/concurrency/byte limits and provider byte/network/request limits are reused. Numerical logic/coefficient/RNG unchanged. Four saved simulation cases differ only in eight adapter-hash/derived-ID fields.

## Actual verification

| Check | Result |
|---|---|
| `python -B scripts/run_tests.py` | 238 passed, zero skips,42.012s; includes five new guard/timeout/CORS tests. |
| `npm test --prefix frontend` | Final133passed/15files,zero skips,6.68s; three targeted public-mode/429/mock tests. |
| Actual loopback HTTP integration | 16passed/4files,4.16s; AI/acquisition disabled. |
| `node scripts/browser_acceptance.mjs --offline` | All13cases PASS: desktop/mobile/tablet, team selection, edits, simulation/comparison, explanation, reset, keyboard, fallback, isolation, disabled/empty discovery and429 recovery. Final mock-route-only change has a separate regression/build recheck. |
| Lint / production build / post-build TypeScript | PASS; final isolated build compile9.1s,types15.3s,7pages1085ms. Public frontend flag enabled. Final desktop journey25.508s and429recovery12.598s rerunsPASS; mock API404. |
| Contract exporters `--check`; numerical parity | All3PASS; four saved cases numerically unchanged. |
| `python -m pip check`; `npm audit --prefix frontend --json` | No broken requirements;0advisories. |
| Bounded fresh live smoke | One selected `m_4eAZc9` request,0retries; current live document unsupported by adapter, not a successful live journey. Persistent allowance28/30. Empty/disabled states verified by HTTP/browser tests; no claim of globally empty fixtures. |
| Genuine Groq | Reused Phase5D's two successful synthetic-only diagnosis/explanation selections; no new calls. Fallback remains verified; provider-derived evidence never sent externally. |

## Publication safety

Scanned361historical text blobs (up to2MB each), commit messages, candidate source and frontend static assets for configured credentials and common key signatures: no findings; secret values never printed. Unverified hero binaries remain in prior Git history. **Do not publish or transfer this Git history or upload the working repository wholesale.** Their public copies are absent and byte-identical originals remain ignored locally. Environment/data/temp/build directories are ignored; no historical bundle enters the release.

`python -B scripts/prepare_release.py` creates the reviewed allowlisted source at `tmp/phase5f/deploy-source`, with SHA256 manifest. It copies runtime Python source, frontend source/config/lockfile and this deployment note; excludes Git, all real data, environment secrets, caches/dependencies/tests, binaries including the unverified hero media and unverified favicon. It refuses an existing target. Upload **only this sanitized source directory** using the hosting provider's source/archive workflow. This is not permission to push the original repository. Local `.next` is a loopback test build and must not be deployed.

Prepared105allowlisted files; manifest/exclusion/credential checks pass. Backend smoke from this directory passed health, disabled live/history and synthetic no-change equality. A final shared-output check initially encountered the wrong loopback origin/missing build; acceptance was isolated using `XICRAFT_NEXT_DIST_DIR=.next-phase5f` for both build/start and rerun successfully. This optional test-output setting defaults to `.next` for hosting; generated Next typings are regenerated by `npm run build` and are not transferred. Do not reuse any local test build. A clean hosting install/build is still required.

## Exact deployment configuration

| Item | Configuration |
|---|---|
| Backend deployment root | `.` inside sanitized `deploy-source` (not `backend`; shared kernel lives under `scripts/`). |
| Python | Tested/pinned3.13.15 (`.python-version`); install on host explicitly. |
| Backend install | `python -m pip install -r backend/requirements.txt` |
| Backend startup | `python -B scripts/start_release.py` |
| Health | GET `/health`, expected200/statusok. |
| Frontend root | `frontend` inside sanitized source. |
| Node / framework | TestedNode24.18.0, package engines24.x; Next.js16.5.0/React19.3.1 App Router. Requires Node SSR/functions, not static-only hosting. |
| Frontend install/build | `npm ci --include=dev`, then `npm run build`. |
| Frontend startup | `npm run start -- --hostname 0.0.0.0 --port "$PORT"` (POSIX hosting shell; host sets PORT). |
| Frontend build variables | `NEXT_PUBLIC_API_BASE_URL=https://YOUR-BACKEND/api/v1`; `NEXT_PUBLIC_RELEASE_MODE=true`. No secret frontend variables. Rebuild after changing these. |
| Backend required release environment | `PORT` from host; `PITCHAPI_ENABLED=true`; `PITCHAPI_PUBLIC_USE_CONFIRMED=true`; server-only `PITCHAPI_API_KEY`; `XICRAFT_CORS_ORIGINS=https://YOUR-FRONTEND`; `XICRAFT_RATE_GLOBAL_PER_MINUTE=120`; `XICRAFT_RATE_CLIENT_PER_MINUTE=30`; `XICRAFT_RATE_MAX_CLIENTS=1024`; `XICRAFT_MAX_BODY_BYTES=65536`; `XICRAFT_MAX_CONCURRENT_SIMULATIONS=2`. Launcher forces `XICRAFT_PUBLIC_RELEASE=true`. |
| Groq environment | Server-only `GROQ_API_KEY`; `AI_ENABLED=true`; `AI_FREE_TIER_CONFIRMED=true` only for the previously verified unpaid project; `GROQ_MODEL=openai/gpt-oss-20b`; `AI_REQUEST_LIMIT=6`; `AI_REQUEST_TIMEOUT_SECONDS=10`; `AI_RETRIES=0`; `AI_MAX_CONCURRENT_REQUESTS=2`. Without key/entitlement/remaining allowance the deterministic fallback is expected. |
| Optional existing AI bounds | Defaults: `AI_CACHE_SIZE=64`, `AI_CACHE_TTL_SECONDS=600`, `AI_RESULT_SIZE=128`, `AI_RESULT_TTL_SECONDS=7200`, `AI_MAX_INPUT_BYTES=48000`, `AI_MAX_OUTPUT_BYTES=16000`, `AI_MAX_OUTPUT_TOKENS=2048`. |
| Provider environment | Authorized public live access requires server-only `PITCHAPI_API_KEY`, `PITCHAPI_BASE_URL`, `PITCHAPI_REQUEST_LIMIT`(max30), `PITCHAPI_DISCOVERY_TTL`, `PITCHAPI_DETAIL_TTL`, `XICRAFT_SNAPSHOT_SIZE`, `XICRAFT_SNAPSHOT_TTL`, `XICRAFT_REPLAY_DIRECTORY`; do not enable/copy replay data. |
| Topology | Exactly one backend instance/one Uvicorn worker; no horizontal autoscaling, serverless invocation processes, rolling overlap or worker replication. In-memory snapshots/results/budgets reset on restart. Launcher enforces one worker,32connections,64backlog,5skeepalive; numerical execution is bounded by runs/config/concurrency, not a claimed hard CPU cancellation deadline. |
| Proxy/CORS | TLS at host edge; one exact HTTPS frontend origin, no wildcard. Launcher disables forwarded-header trust. Behind a proxy, clients conservatively share the proxy's bucket. Enable real-IP forwarding only after separately configuring the exact trusted proxy chain; never trust public X-Forwarded-For. CORS is not authentication. |

## Remaining prerequisites / gate

1. Owner selects a host supporting the roots, Python/Node versions, long-running single-instance backend, TLS and archive/source upload without old Git history. Backend needs at least1GB RAM recommended, outbound Groq HTTPS, and host request timeout at least30seconds. Hosted install/runtime availability, latency and memory have not been measured.
2. Configure actual backend/frontend HTTPS domains, CORS, frontend build variables and server-only free-tier Groq secret. Enforce account/project unpaid access and provider-side spending limits. Process budgets are not account-wide: restarts reset them, so avoid restart loops/autoscaling. Six Groq attempts intentionally exhaust into fallback; no paid use authorized.
3. After explicit deployment authorization, install/build from sanitized source and smoke the public desktop/mobile journey, health, genuine live and unsupported-fixture/historical states,429 and fallback. No public URL exists yet; local tests are not hosted acceptance.

Original historical/observed-event blockers are deferred by explicit scope, media-artifact inclusion resolved, public-history publication forbidden, and essential app-level resource controls implemented. **CONDITIONAL GO**, for the described single-process live-plus-synthetic release; live availability remains subject to freshness, fixture eligibility and quota. No further feature expansion is needed for this gate.
