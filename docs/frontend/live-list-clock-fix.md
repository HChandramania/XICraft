# Live inventory decoding: reported clock is not a simulation checkpoint

Recorded UTC: 2026-12-06T15:32:28Z. Owner reported a live-list unsupported/inconsistent-response error. **Fixed the discovery decoder; no simulation scope expansion.** No deployment, commit/push, service restart or dependency change.

## Confirmed cause

One actual request to the user's existing local backend returned a structurally valid LIVE_MATCHES_AVAILABLE response with a fixture reporting `clock.period=ET2`, `clock.minute=92`, added32 and elapsed5554. Its discovery cache age was44.3747seconds, so inspection reused cached data instead of making a new provider acquisition. This is a source-reported clock, not a verified valid regulation checkpoint. The current public OpenAPI/live docs do not independently establish ET2 semantics; the backend already excludes periods outside1H/HT/2H, and no alternative interpretation was guessed here.

Frontend `coreMatches.list` applied `number(clock.minute,0,90)`, the engine's regulation bound, to a discovery summary. Minute92 triggered `invalid_response`, discarding the whole inventory before any card could explain why intervention was unavailable. This was a frontend adapter bug, not missing credentials or evidence that there were no fixtures.

## Minimal resolution

Keep the nonnegative finite reported minute in the discovery presentation model. Known extra/unknown periods and clocks beyond90 are explicitly unavailable: `eligible=false`, `unchecked=false`, no controllable sides and a reason. Existing MatchCard consequently shows the reported score/minute and disabled Unavailable action. Regulation fixtures remain viewable pending the authoritative detailed context check. No new UI design or approximate data substitution.

The distinction is deliberate: discovery may describe a fixture that is outside model scope; a simulation MatchState still requires supported regulation timing, current players and complete chronological/freshness validation. Direct URLs cannot bypass those backend guards. Nonnumeric clocks, invalid identities/types and inconsistent successful payloads continue to reject. No minute was clamped, extra time modelled, event order guessed or model coefficient changed.

## Verification executed

| Command/evidence | Result |
|---|---|
| `npm.cmd test --prefix frontend` |119tests/12files,zero skips,5.15s; prior113 preserved plus6 regression cases. |
| `npm.cmd run lint --prefix frontend` |Passed, no diagnostics. |
| Production build, API origin8105 |Passed; compile1969ms,types11.4s,7static pages1710ms. |
| Post-build `npm.cmd run typecheck --prefix frontend` |Passed. |
| `.venv/Scripts/python.exe -B -m unittest discover -s tests/production -p test_provider.py -q` |41tests,OK,3.754s; unsupported periods/clock consistency still rejected. |
| Actual Uvicorn + `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` |16tests/4files,zero skips,6.02s; actual HTTP, no external providers. |
| `XICRAFT_LIVE_CAPTURE_PATH=tmp/live-list-debug/response.json` + `node scripts/browser_acceptance.mjs --offline --case=live-extra-time-discovery` |Chrome360x800/touch PASS,4353ms, exact captured backend response replayed locally; then mixed authored ET2/regulation response checked. |
| Working/cached whitespace checks |Passed. |

New tests cover minute92/ET2 without list failure or clock clamping, disabled intervention/card rendering, mixed inventories retaining selectable regulation fixtures, ET1/PEN/beyond90 cases and continued nonnumeric-clock rejection. Browser assertions verify no list error, disabled unsupported card, one selectable regulation card in the mixed list and no overflow. Screenshot inspected at ignored `tmp/phase5e/browser/live-extra-time-discovery.png`. Raw capture is ignored; tracked tests contain fictional teams only. This is local replay of actual response data, not a fresh genuine provider/browser acquisition.

The prior full9 browser cases were not rerun for this narrow adapter fix; their dated evidence remains separate. The script now also offers the focused additional case. No backend application/kernel/dependency or existing test was modified, deleted or skipped. Provider and Groq persisted smoke ledgers remain unchanged at24/30 and2/6. No extra direct provider probe/discovery scan or AI call occurred.

## User impact and remaining limitation

Refresh the frontend (restart/rebuild it if it is not in dev hot-reload mode). The list can now render this response. A provider-reported out-of-scope fixture still cannot be managed; it displays an explicit reason instead of the entire page appearing broken. Supported regulation matches can coexist in the list without being hidden by that fixture. This does not clear historical replay, public rights, event-order or Phase6 release gates.

## Complete modified-file inventory

Relative to this fix's start manifest; all prior formation/Phase5E work preserved:

- `PROGRESS.md`
- `docs/backend/api-reference.md`
- `docs/frontend/live-list-clock-fix.md`
- `frontend/README.md`
- `frontend/lib/api/core.ts`
- `frontend/tests/live-discovery.test.ts`
- `scripts/browser_acceptance.mjs`
