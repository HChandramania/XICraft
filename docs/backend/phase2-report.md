# Phase 2 implementation report

Recorded 2026-12-05T12:23:08.823034+00:00. Owner brief: PitchAPI integration and independent historical replay.

## 1. Executive summary

Implemented production PitchAPI transport, bounded live discovery/normalization, recursively frozen server-owned snapshots, trusted simulation orchestration and independent local historical replay. All 115 original test cases remain passing (two obsolete API expectations updated for the authorized contract expansion); 41 new tests pass: **156 total, zero skips locally**. Exact hardened numerical parity still passes; equations/coefficients/RNG unchanged. Real live FC Goa–Mumbai City normalized and simulated; real historical Universitario–Sport Huancayo reconstructed and replayed with provider disabled. Model remains uncalibrated.

**Verdict: technical implementation verified; Phase 2 review required.** Live discovery deliberately discloses partial coverage and requires owner review; the real replay bundle remains local/ignored pending public packaging approval. This is not full release/P0 clearance. No Phase 3, frontend, external AI, public deployment, commit or push.

## 2. Files created and modified

Created backend/app/provider.py, normalization.py, matches.py; scripts/prepare_replay.py, smoke_pitchapi.py, benchmark_phase2.py; tests/production/test_provider.py; this report and phase2-benchmarks.json. Modified backend/app/domain.py, schemas.py, service.py, api.py; backend requirements files; scripts/feasibility/simulation/contracts.py (evidence-tag validation only); tests/production/test_api.py (health mode and six-path expansion expectations only); README.md, TRD.md, PROGRESS.md, .env.example, docs/backend/api-reference.md, docs/feasibility/data-rights.md. Ignored local bundle/smoke/example artifacts are intentionally not packaged. Other prior scripts/tests/result artifacts are preserved.

## 3. Final provider architecture

PitchClient -> bounded shared cache -> PitchProvider -> normalization -> ProviderMatchState -> SnapshotRegistry -> existing run_simulation/engine. HistoricalStore loads integrity-checked local checkpoints without a provider dependency. MatchProvider is a lightweight structural interface, not a framework. Existing engine.py is unchanged; one retained kernel serves all sources. Server-only TrustedSimulationRequest is never accepted as public JSON. A simulation request resolves facts/opposition from the registry; a raw synthetic context retains explicitly unverified authority.

## 4. Dependency changes

Existing exact HTTPX0.28.1/httpcore1.0.9/certifi2026.11.20 pins moved from development-only into runtime requirements because the production provider now needs the existing HTTP client. No new package or version, SDK, database, Redis or numerical library; pip check passes. Python3.13.15. Known Starlette TestClient HTTPX deprecation warning remains disclosed.

## 5. Actual PitchAPI endpoint inventory

Official base https://api.pitchapi.dev/v1, X-API-KEY header. Used: GET /date/{date}?status=all (two cold discovery runs), /date/{date}?status=played (two comparison reads), /matches/{id}/live (five bounded candidates per discovery plus selected-detail checks), /matches/m_1zqjaw (two historical identity reads). Historical preparation reuses retained /matches/{id}, /lineups, /events, /stats and /shots evidence from Phase0B.1; it does not acquire it again. No images, SSE, webhook, export, billing or paid archive routes.

Current [official live reference](https://pitchapi.dev/docs/live) and [OpenAPI](https://pitchapi.dev/openapi.json) inspected 5 December2026: per-match snapshot exists; no dedicated live-list route is documented. Do not invent /live list. Official docs describe header auth, single-match freshness and regulation/extra-time period markers; broader semantics are conservatively rejected until supported.

## 6. Provider authentication status

Actual X-API-KEY requests succeeded. Credentials read from environment or ignored root .env; environment wins, including an explicitly empty value. HTTPS required, no userinfo/query/fragment base URL, redirects refused, proxies not inherited, no auth/body logging. Credential echoes in responses are rejected before parsing/public output. Missing key or disabled provider leaves application, synthetic mode and local replay operational. No account/billing settings changed.

## 7. Actual request usage

**21/30 additional authenticated attempts**, 21 successful HTTP requests, zero transport failures, zero retries; remaining phase allowance9, unused. Two full discovery/comparison/history runs used8 each; five individual selected-live validations used1 each. Persistent reservations: ignored data/unapproved/phase2-smoke/requests.json; acquisition window12:11:02–12:14:38UTC. Latest observed headers: X-Quota-Limit15000; X-Quota-Remaining14969; X-Quota-Reset45918 (provider-returned value, units not independently proven). Prior ten Phase0B.1 requests are separate. No paid expenditure/subscription activated; header quota is observed entitlement, not a billing guarantee.

Client default30 attempts/process includes retries. Smoke reservation cap persists across invocations and reserves before HTTP; restarting a normal backend resets its in-memory counters. Single worker/process limitation is explicit; this phase does not implement account-wide/distributed budgeting.

## 8. Live discovery findings

Cold discovery inspected159 date/all fixtures and at most five of nine time-window candidates. Verified five live IDs: m_2iNjRO, m_4ZchNd, m_2u1UdS, m_3v5Xdb, m_15ZBoX. All five were labelled not_started in date/all and absent from date/played (13 played rows). A second bounded discovery repeated the discrepancy. This confirms the earlier defect; date/played is not a reliable live inventory.

Fallback implemented: current UTC date/all -> kickoff within preceding3hours or source ongoing status -> at most5 /live verifications. Scheduled/completed documents never become live. Responses always disclose partial=true, candidate/checked counts, possible previous-day/cap omissions and NO_LIVE_MATCHES_VERIFIED instead of asserting global emptiness. Discovery failure/empty is HTTP200 state. **Broader discovery coverage remains partial and needs owner review; no P0 downgrade is claimed.**

## 9. Detailed match field mapping

IDs/names: home_team/away_team, match_id. Score: score_home/score_away, reconciled against complete scoring events. Clock: clock.period/minute/added/elapsed_seconds/display. XIs/shape: lineups.home/away.confirmed/starters/subs/formation. Current player cross-check: on_pitch.player_id/status. Incidents: live events.type/minute/added/player_out/player_in/player/team_id; historical events.event_type/minute/minute_added/period/player.id/sub_in_player.id. Only recognized incident semantics are supported; ambiguous penalty/event forms reject. Stats: total_shots numeric count strings, duplicate-key agreement required. Missing stats remain None and use unchanged explicit priors; zero remains observed zero. Live aggregate xG is omitted because shot coverage cannot be established from that aggregate alone. Historical FirstHalf shots[].expected_goals reconciles to FirstHalf total_shots, with partial/missing coverage retained.

Competition is unavailable in a single live document and remains explicitly unavailable in detail unless supplied; discovery carries date inventory league name. No extra request joins temporal score/stat fields. Source update timestamp unknown; fetched_at/age_seconds/stale describe provider snapshot cache only. No ratings, images, inferred pressing/manager intent or invented player attributes enter the model. Shots on target are not an engine input; this implementation does not expose an unverified normalized SOT feature.

## 10. Match clock handling

Supported 1H/HT/2H only, ongoing live status required. Numeric minute/added/elapsed must reconcile; only absolute regulation-minute clock semantics accepted. 1H0–45, HT45, 2H45–90; positive added time only at45/90. Retrieval time never becomes match time. Added time/source clock is retained in acquisition context; model uses nominal minute and 90-minute remaining horizon per approved approximation. FirstHalf historical filtering retains45+added incidents while model exposure stays45. Scheduled/completed/suspended/abandoned/ET/shootouts/unknown or inconsistent clocks reject eligibility. Synthetic tests cover supported/unsupported states; real production live verification covered1H, plus safe rejection of a2H ambiguous-player state. Positive real HT/stoppage/ET normalization remains unverified, not falsely claimed.

## 11. Current player reconstruction findings

Reuses validated provider-neutral reconstruct() logic with confirmed starting XIs, explicit immutable incident boundary and server cutoff. Player changes must have stable identities, valid unused bench incoming player, active outgoing player and no re-entry. Stable duplicate IDs with identical projection deduplicate; conflicting duplicates reject. Without source event IDs, ambiguous duplicates reject. Same-minute player changes lacking authoritative ordering reject conservatively, even when a looser algorithm might be possible. Unsorted change streams reject. Dismissed players are never restored; non11v11 blocks intervention. Live source on_pitch must exactly match reconstruction.

Actual historical prefix substitution succeeds; FC Goa–Mumbai City live supported. Konyaspor–Gaziantep m_2iNjRO safely rejected for same-minute player changes. Bangkok–Pattani m_15ZBoX and Chonburi–Rasisalai m_4ZchNd safely rejected for unsupported starting catalogue formation. Real dismissal behavior not sampled; mocked dismissal/count cases pass.

## 12. Formation and tactical provenance

Starting provider formation is observed; verified current formation remains None/unknown. Nominal slots derive from confirmed starting-grid position-code order plus supported shape. Substitute inherits outgoing nominal slot only as an explicit model assumption. Role eligibility groups are labelled editor assumptions, not measured abilities/current positional assignments. Neutral six-control .5 tactics, defensive_width/counter_threat .5 and unchanged equal-strength priors are assumed for both sides. Both teams can be controlled; fixed rival policy is used identically in baseline/alternative. No adaptive opponent or tactical inference masquerading as observation.

## 13. Snapshot consistency and immutability

Live essential context comes from one provider /live document; identity, score, clock, source current players and incident reconstruction reconcile before creation. No multi-endpoint temporal merge, retry-for-atomicity or guarantee of provider atomicity. Unknown/stale provider freshness blocks snapshot creation; stale discovery remains display-only. Registry creates a new UUID, fully validates ProviderMatchState and freezes nested tuples/Pydantic models. Hash binds normalized checkpoint; acquisition context records provider freshness/source clock separately. Old snapshots never consult provider on GET/simulation and never receive future incidents. GET does not extend TTL or mutate contents. Tampering and source-future-mutation tests pass.

## 14. Snapshot registry lifecycle

Adopted proposal128 entries, TTL7200seconds, configurable size1–1024/TTL60–86400. FIFO capacity eviction; missing/evicted404 SNAPSHOT_NOT_FOUND. Expiry410 SNAPSHOT_EXPIRED while bounded tombstone retained; older tombstones become404. At most128 active entries and128 expiry tombstones by default. Process-local monotonic expiry plus UTC creation/expiry for clients. In-memory registry/cache does not survive restart or share across workers; one worker. No persistent database.

## 15. Historical fixture selection

Selected Universitario–Sport Huancayo, PitchAPI m_1zqjaw, Liga1 season2026, kickoff2026-12-05T01:30:00Z. Previously verified provider resources support confirmed3-5-2/4-2-3-1 starting XIs, prefix substitution and scoped shot evidence. Tactical motivation: trailing Sport Huancayo at halftime can explore attack/cover trade-offs; this is a design interpretation, not causal analysis. Germany–Japan/StatsBomb3857284 remains research-only with its existing separate rights restrictions; no automatic public use or provider substitution.

## 16. Historical checkpoint validation

Deterministic end_of_FirstHalf: score2–1, 11v11 after one substitution, shots8/4; source shot-level xG reconciles to first-half totals. Confirmed bench identity supports player replacement; nominal inherited slot is labelled assumed. Source added-time goal retained. Final score/status, second-half events/statistics/shots and full-match ratings do not initialize the checkpoint. Production preparation from retained real source succeeded; retained Phase0B.1 validator also executed. Original research hash/artifacts remain preserved; production normalizer has its own schema/hash.

## 17. Historical bundle rights and packaging status

replay-bundle-v1/pitchapi-checkpoint-v1, minimized normalized state/original plans, source ID, checkpoint definition, actual acquisition time, preparation UTC, provenance/assumptions, rights references and canonical integrity hash. Prepared with scripts/prepare_replay.py using retained source files; no new acquisition. Bundle is under ignored data/unapproved/phase2 and marked local-only/public approval pending. No raw response, crests, photos, ratings or continuation included.

Provider-level broad permission remains established; independent upstream rights remain unresolved. **Public bundle packaging/deployment gate retained.** Clean checkout has no committed real replay: historical inventory reports unavailable until an appropriately permitted local bundle is installed. Synthetic demo is separate and does not satisfy real replay. No public source-data or external AI transfer occurred.

## 18. Future-data isolation findings

Production historical projection reads only first-half events, first-half stats and first-half shot rows; no full-match score/status/ratings/position intervals/full-response hashes. Tests poison final metadata and all later periods without changing normalized checkpoint content. Bundle integrity rejects modified content; loaded snapshot is detached/frozen. Actual continuation is absent, not co-located with numerical inputs; existing research continuation stays separately ignored. No actual-continuation reveal endpoint is implemented in this phase. The engine does not need actual future data; model uncertainty and external xG training cutoff remain limitations.

## 19. REST API capabilities

All seven requested match/snapshot paths implemented exactly; six original paths preserved. Existing simulations and simulations/validate accept original synthetic requests or strict snapshot-reference requests; no duplicate numerical endpoint. Snapshot creation accepts only empty JSON object. Structured error/eligibility/inventory codes documented in [API reference](api-reference.md). OpenAPI contains13 distinct paths. Provider failure state keeps replay/synthetic entry points functional. Request body, numerical concurrency/run bounds retained. Health correctly describes optional live/local replay.

## 20. Actual example snapshot response

Actual executed loopback historical snapshot excerpt (other fields omitted for brevity):

```json
{
  "snapshot_id": "snapshot-a66b317e6a1241ad9784da98b7cc712d",
  "created_at_utc": "2026-12-05T12:21:27.004366Z",
  "expires_at_utc": "2026-12-05T14:21:27.004366Z",
  "content_hash": "e9196f7eb411ee491943214d62d5a53c6a2f4a7c005cf0a71b52da5528ffd236",
  "normalizer_version": "pitchapi-checkpoint-v1",
  "checkpoint": {
    "source_type": "historical",
    "source_provider": "pitchapi",
    "provider_match_id": "m_1zqjaw",
    "minute": 45,
    "remaining_minutes": 45,
    "score": [
      2,
      1
    ]
  }
}
```

[Full local response](../../data/unapproved/phase2-examples/snapshot-response.json) is ignored/local-only, unavailable in clean checkout. UUID/time/hash are from the executed request, not invented placeholders.

## 21. Actual example snapshot-backed simulation response

Executed historical no-change simulation, controlled Sport Huancayo:

```json
{
  "snapshot_id": "snapshot-a66b317e6a1241ad9784da98b7cc712d",
  "source_type": "historical",
  "synthetic": false,
  "snapshot_authority": "server-owned provider checkpoint",
  "seed": 20261205,
  "runs": 2000,
  "baseline_probabilities": {
    "win": 0.0585,
    "draw": 0.17,
    "loss": 0.7715
  },
  "probability_delta_pp": {
    "win": 0.0,
    "draw": 0.0,
    "loss": 0.0
  }
}
```

[Full local request](../../data/unapproved/phase2-examples/simulation-request.json) and [response](../../data/unapproved/phase2-examples/simulation-response.json) remain ignored. Both branches exactly equal for no-change. Real live FC Goa–Mumbai City at minute41, score0–0, 2000runs also succeeded (win .1615/draw .5185/loss .32 for FC Goa in that recorded run). These are uncalibrated simulated outputs, not observed future outcomes or a forecast claim.

## 22. Cache and request-deduplication behavior

Provider cache64 entries, default live detail15s; discovery cache1 entry/default45s. TTL values configurable within safe bounds. Cache returns detached copies; identical successful concurrent reads coalesce under a lock. Cold requests for different keys serialize too (simple MVP head-of-line blocking trade-off). Failed loads are not cached; retry budget still bounds attempts. Discovery can fall back to stale data at most120s beyond TTL on provider-unavailable, explicitly cache_stale=true; detailed snapshots never use stale outage fallback. Source cache age, local cache age, acquisition time and unknown upstream update time remain distinct. Historical bundle loaded once at startup; replay performs zero HTTP. No Redis, background job or continuous polling.

## 23. Performance measurements

Real provider: two cold discovery calls2.843918/2.853230seconds (six provider requests each), cached .000254/.000196seconds. Principal supported live cold detail .581467/.528412/.542184seconds over three independent reads; corresponding network .574066/.521896/.534672seconds. Local remainder around .006–.007seconds includes normalization/clock/validation, not independent CPU profiling. Live snapshot creation .001585–.002271seconds; full simulation service .121758–.153154seconds (2000runs).

Five-repeat latest local historical measurements: bundle load median 0.002355s; context HTTP 0.003965s; snapshot creation HTTP 0.005721s; snapshot-backed simulation HTTP 0.132761s (range 0.116074–0.152020s); full service 0.110981s. Real loopback Uvicorn, provider disabled. [Exact local measurements](phase2-benchmarks.json). Previous synthetic Phase1 HTTP median .118447s is context, not same-scenario comparison; no substantial regression established or speedup claimed. Tiny local samples do not establish hosted SLA/cold starts/load capacity. All samples retained; no favorable-seed selection.

## 24. Actual test commands and results

`.venv/Scripts/python.exe -B scripts/run_tests.py` =>156 tests in12.997seconds, OK, zero skips (80feasibility +35original production +41new). Two original API expectations intentionally expanded: health mode and exactly-six-path assumption; other113original cases/expectations and all numerical parity checks preserved. Initial full run had one failure from obsolete six-path count; root cause corrected by asserting all original paths remain. No mathematical expectation weakened.

`.venv/Scripts/python.exe -m pip check` =>No broken requirements found. `.venv/Scripts/python.exe -B scripts/prepare_replay.py` =>exit0, ignored minimized bundle. `.venv/Scripts/python.exe -B scripts/benchmark_phase2.py` =>exit0; actual Uvicorn health/docs/OpenAPI/live-unavailable/historical/detail/snapshot GET+POST/validate/simulate all200, no provider requests, server stopped. `.venv/Scripts/python.exe -B scripts/feasibility/validate_pitchapi.py` =>PASS for retained source prefix/clock/leakage checks (research only; no HTTP). Hygiene/preservation results recorded in PROGRESS. Windows UTF8 and a temporary helper name shadowing inspect were corrected during local scripting; no provider calls or source changes resulted from those tooling failures.

## 25. Real provider smoke-test results

`.venv/Scripts/python.exe -B scripts/smoke_pitchapi.py --authorized-phase2` twice; `--authorized-phase2 --selected-live <id>` five times, bounded by persistent ledger. No automatic test-suite provider calls. Actual21HTTP requests succeeded; three supported FC Goa–Mumbai City production normalized snapshots each reached the same simulation engine with2000runs. Unsupported shape and ambiguous-change rejections are successful guardrail observations, not successful eligible snapshots. No real red-card, own-goal, ET/HT/stoppage positive fixture smoke is claimed. Mocked tests cover those safe boundaries. Existing production fixtures remain credential-free.

## 26. Git status

Staged foundation index retained exactly (SHA256 d1d13a397d57986e277604dcd29e657b18b5e3543eb1be47862197d79bd56573). No git add/commit/push/reset. Original status: staged foundation files, working modifications and untracked backend/docs/scripts/tests; final category layout unchanged. Detailed modified/new files listed above. All original research scripts/results preserved except the explicitly required evidence-classification contract extension. Actual raw/local bundle/example data stays ignored. No secrets added.

## 27. Acceptance matrix

| Criterion | Evidence/status |
|---|---|
| Approved numerical behavior/parity | PASS; exact reference tests, no equations/coefficient changes |
| Original115cases + new integration | PASS156total; two API contract expectations updated |
| Client/auth/timeouts/retries/status/schema/budget | PASS mocks and real header auth;21/30requests |
| Discovery provider semantics | Verified live flags; date-filter defect reproduced; coverage PARTIAL |
| Detail/formation/missingness/clocks/players | PASS supported contexts; conservative rejection elsewhere |
| Immutable snapshots and trusted simulation | PASS; client override/future update rejection, both sides |
| Historical technical checkpoint | PASS actual m_1zqjaw;2–1,8/4shots,11v11 |
| Provider-independent local replay | PASS actual Uvicorn disabled; mocked missing/outage/timeout/429/empty |
| Future-data isolation/integrity | PASS production poisoned suffix tests + retained source validator |
| Real public historical packaging | NOT CLEARED; ignored/local-only, upstream/public gate retained |
| Cache/dedup/bounds | PASS; single-process only |
| Frontend/API readiness |13paths and documented contracts; discovery/packaging caveats require review |
| No frontend/externalAI/public deployment | PASS |

Technical results do not clear public provider-data deployment or automatically approve Phase3. Bounded discovery omissions and packaging status are explicit review items, not silently completed P0 requirements.

## 28. Remaining blockers and limitations

No dedicated list route; current-day/five-candidate discovery can omit matches and has no complete no-live claim. Unsupported formations require rejection, not new model methodology; real source player ordering may be insufficient. Source freshness/atomicity not independently guaranteed. Team intent/current formation/strength/player abilities largely unknown; model assumptions and uncertainty dominate. Aggregate live xG not used without coverage. Optional SOT display mapping deferred. Bundle local-only; clean checkout real replay absent. No reveal feature, external AI/frontend/hosting/auth/database/distributed cache/account-wide budget. Process state lost on restart; one worker. The model is uncalibrated and historical/provider xG training provenance unknown. No unresolved numerical/test/security failure is known within tested scope.

## 29. Decisions requiring owner approval

Review partial discovery and whether broader coverage warrants a provider clarification/explicit subsequent acquisition budget. Review local historical fixture/packaging and preserved public-data deployment gate before publication; no upstream clearance inferred. Phase3 requires separate authorization. No permission is needed to inspect this completed local implementation.

Material implementation choices disclosed: no documented dedicated route -> capped date/all + per-match verification; registry128/two-hour TTL; caches45/15seconds; strict stale/source-order rejection; constrained nominal slot/role-eligibility assumptions; live xG coverage withheld; replay local-only. These are Phase2 bounded MVP choices, not secretly approved product/calibration decisions. Two original API expectations updated for expansion, and one kernel tag gate extended; no numerical methodology deviation. No extra provider integration/scope expansion.

## 30. Recommended Phase 3 frontend integration scope

After report review and explicit authorization: source-mode chooser with honest historical availability; partial live discovery/freshness/error states; detail/eligibility and either-team selection; immutable snapshot creation; original starting shape versus unknown current shape; compatible pitch editor with explicit assumed roles/tactics; validate/simulate via snapshot ID; baseline/alternative probabilities, sensitivity/ledger/provenance/uncalibrated labels; expired snapshot recovery. Keep replay independent and visibly distinguish synthetic fallback. Do not expose credentials or accept client-overwritten match facts. External AI and public hosting need their own approved scope/rights/security gates. **Stopped after Phase2.**

