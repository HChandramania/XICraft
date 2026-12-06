# Same-minute player changes — 6 December 2026

Owner supplied live match `m_0AmV5k` after the ordering error recurred. One bounded selected-match request, no retries or discovery, used the existing persisted acquisition allowance: now 25/30. No Groq call. Raw provider content stays ignored under `tmp/player-change-debug`; no real-source fixture was committed.

## Cause and correction

The normalizer rejected any two player changes at the same reported time, including substitutions involving different players on different teams. Those independent operations commute. It now accepts a batch only when every incoming/outgoing participant ID is distinct, then assigns deterministic processing ordinals. These ordinals do not assert observed source chronology. The final active set and inherited nominal slots are independent of array order. Shared-player dependencies still reject; unsorted distinct times, invalid substitutions, duplicate identities, source-XI disagreement and historical suffix exclusion remain enforced.

A second issue appeared when replaying the captured document: dismissal events contain `player_out: null` and identify the dismissed player in `player`. Selection now follows event semantics: substitution uses `player_out`, dismissal uses `player`. A fictional regression reproduces those explicit null fields.

The normalizer schema remains `pitchapi-checkpoint-v1` for existing bundle compatibility. Conditional field provenance and assumptions record `disjoint-player-changes-v1`; the adapter source hash changes. Generic reconstruction, model coefficients, tactical rules and RNG are unchanged.

## This fixture remains unsupported

The captured minute-73 document reports an earlier second-yellow dismissal and current counts of 10 home versus 11 away players. Exact local replay after both fixes returns `UNSUPPORTED_PLAYER_COUNT`: “Only eleven versus eleven intervention is supported; checkpoint has 10 home and 11 away players.” No snapshot or simulation is created. Supporting reduced-player states requires separately scoped model work; retrying cannot resolve this eligibility limitation.

The match error screen now describes unsupported player counts, periods and eligibility as “This match can't be managed,” retains the reason and return link, and omits the misleading retry action. Transient failures still offer retry. No other layout changes.

## Executed validation

- `.venv/Scripts/python.exe -B -m unittest discover -s tests/production -q`: 141 passed, 18.499s, zero skips. Includes six new ordering, dismissal, lineup and historical-prefix tests.
- `.venv/Scripts/python.exe -B -m unittest discover -s tests/feasibility -v`: 80 passed, 6.969s, zero skips. Total backend: 221.
- `npm.cmd test` in `frontend`: 123 passed in 13 files, zero skips, 7.09s. Includes four permanent/transient error-rendering cases.
- Offline isolated backend on port 8105, AI/acquisition disabled; `npx.cmd vitest run --config vitest.core-integration.config.ts`: 16 actual HTTP integration tests passed, 4.20s.
- Frontend lint, production build and post-build typecheck passed. All three contract exporter `--check` commands passed; fixtures generated only through offline API.
- Four existing simulation cases compared recursively with pre-change fixtures: numerical values and all other fields identical except adapter hashes and derived simulation IDs (eight metadata differences).
- Exact captured document replayed locally; no additional acquisition. `git diff --check` passed. No new browser automation run for this fix; error UI verified through rendering tests and production compilation.

## Files and limits

Task changes: `backend/app/normalization.py`, `frontend/components/matches/match-overview.tsx`, `tests/production/test_simultaneous_changes.py`, `frontend/tests/match-eligibility-rendering.test.ts`, the simulation/advisory contract JSON fixtures, this report and `PROGRESS.md`. Existing unrelated dirty work preserved.

Owner services on ports 8000/3000 were not restarted or stopped; owner previously elected to restart personally. Only the isolated test backend was started. Targeted correction passes locally; this particular fixture remains ineligible. Phase 5E public-release NO-GO remains; no deployment, commit, push or phase advancement.
