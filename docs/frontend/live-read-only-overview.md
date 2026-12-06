# Live overview independent of simulation eligibility

6 December 2026. Owner repeatedly could not open live matches, most recently because provider freshness was stale or unknown. The backend returned only a rejection context; the frontend required an eligible simulation checkpoint to render any match details. Missing player names were not the demonstrated cause.

The live detail response now includes optional `overview` for ineligible contexts whose reported identity, score and clock display validate. It contains two team identities, score, minute and clock display, plus confirmed starting-player IDs/names when all eleven entries validate uniquely. Invalid or unconfirmed player lists are omitted independently. Wrong match identity or invalid essential display fields produce no overview. This is an allowlisted projection of the same acquired document; it adds no acquisition or automatic retry.

The frontend opens that read-only overview with a prominent warning, provider stale/unknown freshness, the original eligibility reason and a disabled control action. Starting names are explicitly starting lineups, with no inferred current players, roles, tactical shape or coordinates. Unverified statistics remain unavailable. Retrieval time is labelled “Retrieved,” not an upstream update time. The reported clock is preserved verbatim. Existing eligible snapshot flows remain unchanged; older backends without overview still produce an explicit error rather than invented facts.

Freshness, clock/event, lineup and numerical eligibility checks remain mandatory for snapshot creation. Read-only facts are never converted into `MatchState` or sent to simulation/AI. This improves access to reported information; it does not establish a successful real-live simulation or resolve upstream freshness.

Validation executed:

- Production Python suite: 146 passed, zero skips, 23.259s. Five new tests cover stale/unknown freshness, HTTP display with snapshot rejection, malformed/unconfirmed names, wrong identity/invalid scores, and unchanged valid checkpoint flow.
- Frontend: 127 tests passed in 14 files, zero skips, 6.38s. Four new tests cover read-only rendering, disabled control, stale/unknown provenance, malformed facts and older-backend behavior.
- Actual HTTP integration on isolated AI/acquisition-disabled port 8105: 16 passed in four files, 4.62s.
- Focused Chrome mobile `stale-live-overview`: PASS, 2.877s. Visible names and warning, disabled control, refresh, no horizontal overflow, no POST or external-provider calls. Screenshot inspected. Existing full browser suite was not rerun.
- Lint, production build and post-build typecheck passed. All three offline contract exporters passed repeat checks. Existing four simulation fixtures retain identical values except eight adapter-hash/derived-ID metadata differences.

Commands: `python -B -m unittest discover -s tests/production -q`; frontend `npm.cmd test`, `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run typecheck`; offline `npx.cmd vitest run --config vitest.core-integration.config.ts`; `node scripts/browser_acceptance.mjs --offline --case=stale-live-overview`; three `scripts/export_*_contracts.py --check` commands. Final focused recheck after formatting: four frontend cases passed (1.72s), lint/build/post-build typecheck passed, and the final production Chrome case passed again (2.792s).

Files: backend `app/matches.py`; frontend API/context types and decoders, `lib/api/core.ts`, match overview component; new backend/frontend overview tests; offline contract fixtures; browser acceptance case; API reference, frontend README, this report and PROGRESS.

No provider or Groq requests during this change (persisted acquisition count remains 26/30). Owner services 8000/3000 were not restarted; isolated test services 8105/3105 only. No dependencies, numerical model changes, commits, deployment or phase advancement. Targeted local acceptance passes; Phase 5E public-release NO-GO remains.
