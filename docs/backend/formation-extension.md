# Formation catalogue extension - 3-4-2-1

Recorded UTC: 2026-12-06T15:16:15Z. Owner requested more formations after the selected live fixture was rejected. Implemented the smallest observed gap: **3-4-2-1**, bringing the catalogue to6. No Phase6/deployment, commit, push or new dependency.

## What changed

The actual provider reported home4-3-3 and away3-4-2-1 for `m_3SO8Q5`, both confirmed eleven-player lineups. The new explicit template is GK;CB/CB/CB;WB/CM/CM/WB;AM/AM;ST. It reuses the existing role-resource rules, instruction vocabulary and coordinate-row generator. This is a nominal model layout, not verified current tracking or proof of optimal tactics.

Updated shared kernel formation registry, Python Literal contract, single frontend formation/type list and runtime decoder together. API catalogue derives its eleven slots/coordinates from that same registry. Existing dropdown, compatible-assignment search, validation, numerical engine, immutable opposition and trusted explanation flow work without special-case bonuses or a mock numerical substitute. Unsupported shapes and illegal player assignments remain errors. Source starting shape and unknown/assumed current formation remain distinct.

The new client accepts the complete original five-template catalogue during owner-controlled restart rollout; it still rejects incomplete original sets, duplicates, unknown shapes and malformed slots. It offers only templates actually returned by the backend. At inspection the port8000 service still served five templates; the owner explicitly elected to restart it themselves. No agent restart/stop targeted that service. A later check found port8000 not responding, so its final availability is not claimed. Restart the backend using its normal configuration, then refresh/restart frontend as appropriate. This does not require a key edit.

Visual inspection exposed marker labels displaying original player roles after a formation reassignment. Where shirt numbers are unavailable, the edited pitch now shows the assigned slot role; the player editor still displays original role versus Playing slot. The static Original view also uses a role fallback rather than blank circles. Existing real shirt numbers are unchanged.

## Numerical authority and provenance

No coefficient, role weight, rate/quality equation, simulation algorithm, RNG/seed, old formation tuple, snapshot, opposition policy or legality rule was retuned. The registry adds an input template composed from previously supported roles. The new allocation conserves the same ten outfield resources; validation still requires exactly11 unique players/slots and one GK. Qualification: support means the input is implemented coherently, not that its football effects are empirically calibrated.

Captured four actual pre-change simulation API fixtures under ignored `tmp/formation-extension/before-simulations.json`. A recursive before/after comparison passed: ALL numerical/branch/timeline/sensitivity/rule-ledger/input fields are identical. Only `metadata.implementation_hash`, `metadata.adapter_hash`, sensitivity implementation hash and derived simulation IDs changed, as required to record changed source. No provenance hash was frozen to conceal the extension. The previous model/kernel/allocation/sensitivity/stream tags remain; the implementation hash distinguishes this catalogue change without changing old random streams. Existing historical optimization/search artifacts were not rewritten or reinterpreted as evidence for the new template.

Actual offline API exporters regenerated catalogue/simulation/advisory fixtures; these contain independently authored fictional data only. Original simulation fixtures change only provenance/derived IDs; the catalogue adds one template. The genuine Phase5D Groq artifact remains unchanged historical evidence. No source-backed data was sent to AI.

## Executed verification

| Command | Actual result |
|---|---|
| `.venv/Scripts/python.exe -B scripts/run_tests.py` |215tests,zero skips,OK,19.107s; original212+3 focused formation tests. |
| `npm.cmd test --prefix frontend` |11files/113tests,zero skips,10.17s; prior111+new-template/legacy-rollout tests. |
| Actual Uvicorn + `npm.cmd exec -- vitest run --config vitest.core-integration.config.ts` |4files/16tests,zero skips,4.75s; one added real HTTP new-template validation/simulation test. |
| `node scripts/browser_acceptance.mjs --offline` |All9 Chrome cases passed; old8 preserved plus explicit new-template pitch/simulation/explanation and Original-view labels. |
| `... --offline --case=formation-extension` after final build |Focused new-template case PASS,7653ms; rerun is not a tenth unique test. |
| `npm.cmd run lint --prefix frontend` |Passed without final diagnostics. |
| Production build with API8105, then post-build tsc |Passed; compile2.9s,types6.1s,7static pages966ms; tsc passed. |
| Core/simulation/advisory exporters, then each `--check` |Passed against actual offline API; no external provider call. |
| Old-input recursive parity check |Only honest provenance hashes/result IDs differ. |
| `git diff --check`, cached whitespace check |Passed; index/commits untouched. |

Backend tests cover catalogue/enum agreement, role/row/slot counts, bounds/conserved resources, non-neutral numerical effect, deterministic repeats, immutable original/opposition, source-shaped3-4-2-1 as original for either team and exact no-change equality. Frontend tests cover actual role order, legal switching with conserved player identities, safe older-backend compatibility and rejection of missing/unknown shapes. The actual HTTP test and Chrome case exercise the real catalogue, dropdown,11-player/two-AM pitch, original toggle, validation, simulation and explanation. Screenshot `tmp/phase5e/browser/formation-extension.png` was inspected; logs/screenshots/tooling remain ignored.

Existing API test count5 became6 deliberately. The prior test that treated3-4-2-1 as unsupported now rejects2-3-5, preserving unsupported-shape coverage while testing the new shape explicitly. No valid regression was removed/skipped/weakened. An initial ad-hoc parity-check helper had a variable-shadowing error; it was corrected and the complete comparison rerun successfully. Existing Next parent-lock/Vite config-loader/Starlette deprecation warnings remain; no dependency upgrades.

## Selected live fixture still has another blocker

Exactly2 additional selected-match requests,0retries,0discovery scans/Groq calls; persistent provider cap is24/30. The first identified the actual missing starting shape. The second, at2026-12-06T13:46:35Z with updated code, passed the formation gate but returned:

`MATCH_CONTEXT_INCONSISTENT: Same-minute player changes lack verified order`

This is an independent chronological integrity restriction. The current code does not guess event order, invent a lineup or weaken freshness checks to force the match through. No snapshot/simulation was created for that ineligible real context. Locally authored source-shaped tests prove the shape is supported when all other eligibility conditions hold. No further provider request is needed for this extension. Prior one-request freshness diagnosis/Phase5E counts remain accurate dated history.

## Scope and gate

**PASS for the targeted formation extension and local regressions.** Activation awaits the owner's chosen backend restart. This particular live context remains blocked by ambiguous player changes. Public deployment retains the Phase5E NO-GO and all unrelated rights/replay/reveal/hosting prerequisites. No automatic next phase or further numerical expansion.

## Complete modified-file inventory

Relative to the formation-task start manifest (preserves prior Phase5E work, including already-quarantined media):

- `PROGRESS.md`
- `README.md`
- `TRD.md`
- `backend/app/domain.py`
- `docs/backend/api-reference.md`
- `docs/backend/formation-extension.md`
- `docs/integration/manual-browser-checklist.md`
- `frontend/README.md`
- `frontend/components/tactics/football-pitch.tsx`
- `frontend/lib/api/contracts.ts`
- `frontend/tests/core-api.test.ts`
- `frontend/tests/core-backend.integration.ts`
- `frontend/tests/fixtures/advisory-contracts.json`
- `frontend/tests/fixtures/core-contracts.json`
- `frontend/tests/fixtures/simulation-contracts.json`
- `frontend/tests/simulation-backend.integration.ts`
- `frontend/types/backend.ts`
- `scripts/browser_acceptance.mjs`
- `scripts/feasibility/simulation/contracts.py`
- `tests/production/test_api.py`
- `tests/production/test_formations.py`
- `tests/production/test_provider.py`
