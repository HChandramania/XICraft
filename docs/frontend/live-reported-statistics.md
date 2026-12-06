# Provider-reported live statistics

6 December 2026. Owner requested possession, shots, shots on target and xG for each live game. Saved PitchAPI documents already contained these values; the frontend previously set three of the four metrics to null.

Each live detail context now carries an optional `reported_stats` projection from that same match document. It is available for eligible and rejected/read-only contexts after match identity validation. No additional endpoint, acquisition, retry or provider is introduced.

| Display field | PitchAPI key | Accepted range |
|---|---|---|
| possession | `BallPossesion` | 0–100 |
| shots | `total_shots` | integer 0–2000 |
| shots_on_target | `ShotsOnTarget` | integer 0–2000 |
| xg | `expected_goals` | 0–200 |

These generous bounds reject malformed display values; they are not model coefficients. Only observed exact keys are mapped. Finite numbers and plain unsigned decimal strings are accepted; counts must be integers. Missing fields, booleans, malformed values, nonfinite/out-of-range values and conflicting duplicate rows remain null independently for each side. Equal duplicate values and real zeros are retained. The projection uses whole-document `stats`, never substitutes half-specific statistics or another match's values.

The match page now labels these as reported statistics, shows source freshness and explains that reported xG is not a simulation prediction. Partial values remain visible; missing/unverified values are unavailable rather than zero. Historical/demo mappings remain unchanged. Older backends without this optional field retain the existing limited fallback until restarted.

Reported statistics are separate from immutable numerical checkpoint evidence. Aggregate xG is not converted into shot-quality coverage, simulation inputs or AI numerical claims. Snapshot eligibility checks remain unchanged. Source freshness and cross-field consistency are not independently certified by this display projection; stale/inconsistent documents retain existing warnings and control restrictions.

Executed validation:

- `.venv/Scripts/python.exe -B -m unittest discover -s tests/production -q`: 152 passed, zero skips, 23.755s. Six new tests cover keys/zero, absent/partial/conflicting data, malformed values, per-document isolation, rejected contexts, wrong identities and unchanged numerical evidence.
- Frontend `npm.cmd test`: 130 passed in 14 files, zero skips, 7.71s. Three new cases cover eligible/read-only rendering, all four values, malformed contracts and one-sided zero.
- Offline isolated HTTP `npx.cmd vitest run --config vitest.core-integration.config.ts`: 16 passed in four files, 5.94s.
- Focused production Chrome mobile case `node scripts/browser_acceptance.mjs --offline --case=stale-live-overview`: PASS, 3.143s, including possession/xG display, stale warning, disabled control, refresh and no overflow/external calls. Full browser suite not rerun.
- Lint, production build and post-build typecheck passed. All three exporter repeat checks passed. Four saved simulation cases remain identical except eight adapter-hash/derived-ID metadata fields.
- Previously captured real document replayed locally: possession69/31,shots16/5,shots-on-target3/3,xG1.07/1.02 correctly projected. No new real acquisition or Groq call; persisted smoke allowance remains26/30. This is not proof that every fixture supplies every metric.

Files: new `backend/app/reported_stats.py` and its production tests; match context in `backend/app/matches.py`; frontend context types/decoder, API mapping, match statistics component and overview tests; fixture exporter/JSON contracts and browser acceptance case; API reference, frontend README, this report and PROGRESS.

Targeted local gate PASS. User services8000/3000 left untouched per prior instruction; only own offline test services8105/3105 used. No dependencies, numerical changes, commit, push, deployment or phase advancement. Existing Phase5E public-release NO-GO remains.
