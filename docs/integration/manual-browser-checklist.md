# Reproducible browser acceptance checklist

Phase 5E, 6 December 2026. This is both the local automation recipe and a remaining human acceptance procedure. Automated Chrome checks are genuine browser tests, not a formal accessibility certification or a 2-3 person usability study. See [acceptance matrix](acceptance-matrix.md) for observed statuses and [release blockers](release-blockers.md) before publication.

## Start the real application

From the repository root, in terminal A:

```powershell
$env:PITCHAPI_ENABLED='false'
$env:AI_ENABLED='false'
$env:XICRAFT_CORS_ORIGINS='http://127.0.0.1:3105,http://localhost:3105'
.venv/Scripts/python.exe -B -m uvicorn backend.app.api:app --host 127.0.0.1 --port 8105 --workers 1
```

In terminal B, build then run the production frontend:

```powershell
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8105/api/v1'
npm.cmd run build --prefix frontend
npm.cmd run typecheck --prefix frontend
npm.cmd run start --prefix frontend -- --hostname 127.0.0.1 --port 3105
```

Public configuration is embedded at build time. Changing the API origin requires rebuilding; match CORS to the exact browser origin. Server simulation/CORS/provider controls read process environment; Groq flags/key and PitchAPI key additionally support ignored root `.env`. Never print a key or put one in `NEXT_PUBLIC_`. `/health` is liveness/model information, not an external-service readiness guarantee. AI status is configuration readiness, not health.

## Isolated automated browser run

The CUA browser inventory was empty and no in-app browser was available. Phase 5E explicitly permits a justified isolated browser-testing dependency; the remedy used installed Chrome with a fresh profile and pinned `playwright-core` under ignored `tmp`, without downloading a browser or changing application dependencies.

```powershell
npm.cmd install --prefix tmp/phase5e/browser-tools --save-exact --ignore-scripts --no-audit --no-fund playwright-core@1.65.2
node scripts/browser_acceptance.mjs --offline
```

Requires installed Google Chrome and Node >=20. Tested Node24.11.0, Chrome158.0.8127.91. The script refuses non-loopback origins, requires actual AI status disabled and provider unavailable, and blocks browser traffic to every other origin. All legitimate core requests use the real Uvicorn process. Only labelled failure cases intercept network responses or delay/abort requests; no external provider failure is deliberately induced. Do not enable live acquisition or AI for this suite. Phase5D's two genuine Groq successes are reused; no additional request is needed.

Eight separately isolated cases: desktop1440x1000, mobile360x800 with touch, tablet768x1024 with touch, keyboard1280x900, failure/isolation, discovery/invalid routes, controlled advisory failures, and lineup/pending advisory. Run one case with `--case=keyboard` (or the case name in the script). The suite writes sanitized results, network timings and screenshots to ignored `tmp/phase5e/browser/`. A failed case remains failed; there are no automatic retries or skip-to-pass semantics. Testing waits for the visible active route because Next Activity retains hidden DOM/state.

The optional actual HTTP suite is separate:

```powershell
cd frontend
$env:NEXT_PUBLIC_API_BASE_URL='http://127.0.0.1:8105/api/v1'
$env:XICRAFT_CORE_SMOKE_AUTHORIZED='offline'
npm.cmd exec -- vitest run --config vitest.core-integration.config.ts
```

## Human desktop procedure (results to record, not yet a human pass)

1. Open a clean browser session at127.0.0.1:3105 at1440x1000 and1280x900. Open DevTools Console/Network, preserve logs. Confirm labelled fictional S02/S04, no invented real match fallback, and exact loopback API requests. Record discovery/load timings and screenshots.
2. Open S02 via **View match**, select Aster, **Take control**. Confirm checkpoint0-1/minute45, eleven current players, unknown shirt numbers/current formation, fixed assumed opponent and absent bench-substitution control. An unsupported substitution is NOT APPLICABLE, not a completed feature.
3. Request **Diagnose checkpoint** once. Confirm loading then labelled deterministic summary while AI is disabled, all qualifications/provenance accessible, frozen-checkpoint scope, no tactical mutation. Status GET is permitted automatically; diagnosis/explain POST must be manual.
4. Run without changes. Confirm baseline/alternative equality, W/D/L sum to100% subject to rounding, controlled-team perspective, expected remaining/final metrics, sampled-versus-analytical percentage-point distinction, uncalibrated/hypothetical labels and representative timeline score consistency. Record actual response values next to screenshots.
5. Explain the result. Confirm explanation ID equals exposed server header, not local result UUID; all evidence remains associated with this comparison. Expand provenance and metadata; long IDs must wrap.
6. **Refine & rerun**. Change width, formation and a compatible player action. Test click/select swap of compatible CBs; attempt GK/outfield swap and confirm clear rejection. No original player, checkpoint or opponent policy may change. Repeat simulation/explanation; inspect signed trade-offs rather than assuming improvement.
7. Edit again, then open a prior comparison. Confirm **Earlier tactical configuration** and disabled new explanation request. **Reset to original** must restore the actual plan and allow no-change simulation. Test browser Back/Forward and reload recovery without hidden reruns.
8. Switch to Birch, then S04 and the other team. Confirm no previous team's visible advice/draft/result appears as current. Repeated clicks must not duplicate pending simulation/advice. Controls/reset are disabled during simulation; diagnosis can remain pending through a draft reset because its scope is the original checkpoint.
9. Check Live with acquisition disabled, Historical with/without an installed local bundle, empty search/list, invalid match/sandbox/result URLs and retry actions. A local replay may run only locally; it does not certify a bundled public replay. Confirm actual reveal is explicitly unavailable and no final score is exposed as a baseline.
10. Record real console/page errors and failed requests. The final build uses original CSS/SVG media; no image/video request should occur and old public media paths must return404. Do not count deliberate negative-path or controlled fault responses as spontaneous application failures. Do not hide unexpected errors. Verify the media exclusion and retained layout; see the separate remediation document.

## Mobile/tablet procedure

At360x800 and768x1024, repeat the supported journey and expand all result/advisory sections. Verify main-panel document width, no clipped provenance text, stacked order, scrolling to all six tactics, player-editor dropdowns, touch selection, simulation action bar, reset/refine, menu and modal use. Distinguish viewport/touch emulation from physical-device testing; Safari/Firefox/real-device coverage is not established by Chrome emulation. Record any small touch targets or optional cosmetic issues separately from inability to complete the task.

## Keyboard procedure

Use Tab/Shift+Tab and Enter/Space from Match Centre to select a team and enter the sandbox. Confirm visible focus; arrow/Home/End operation of named sliders and keyboard dropdown selection; player editor and compatible swap without dragging; Escape closes player editor. Full-screen pitch must receive/contain focus, nested editor Escape must leave the pitch open, and closing the pitch must restore focus to its trigger. Check Methodology/menu focus containment and Escape. Complete simulation, explanation and reset by keyboard. Do not claim formal WCAG or screen-reader compliance from these checks; screen readers, contrast and full ARIA pattern auditing need separate verification.

## Controlled failure procedure

Use only local route interception or authored fixture responses for backend outage, empty/unavailable provider, simulation503, malformed advisory, timeout/rate-limit/provider-error/unsupported-evidence fallback and delayed requests. Preserve the draft, allow explicit retry and simulation with AI unavailable, cancel late responses after navigation, and verify no old-session content becomes current. The automation records these faults separately. Never exhaust real quotas, send real source data to Groq or resimulate automatically to repair missing/expired references.

## Outstanding manual/release evidence

Human first-use study (proposed2-3 fans/under2minutes), physical devices, screen readers/formal accessibility, fresh live-provider browsing, public URL/hosted cold-start/SLA and public release permissions remain separate requirements. Do not publish until every P0 in [release blockers](release-blockers.md) has an owner-approved resolution. No Phase6 authorization follows from running this checklist.

## Later owner-requested formation extension regression

The original Phase5E evidence contains eight cases. The current script adds a ninth `formation-extension` case: select3-4-2-1 from the real catalogue, check11 players/two visible AM markers, toggle Original to verify readable fallback roles, return to Your XI, simulate and request a trusted explanation. Original/opposition policies must remain unchanged. Run `node scripts/browser_acceptance.mjs --offline --case=formation-extension` for the focused check. The extension report records current counts and backend restart status separately from the dated Phase5E release verdict.
