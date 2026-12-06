# Eligibility changes while choosing a team

6 December 2026. Owner supplied `m_4eAZc9` after an eligible overview was followed by a stale-provider error on **Take control**.

One bounded selected-match acquisition confirmed `stale=true`, `age_seconds=12`, status started, clock2H/90+3, fetched_at2026-12-06T16:19:55Z. The provider's stale flag is decisive; no undocumented freshness threshold is inferred from the age. Current eligibility is false. No snapshot was created for this real fixture. No discovery/retry/Groq call; persisted smoke count27/30. Raw capture stays ignored in `tmp/player-change-debug/m_4eAZc9.json`.

The existing snapshot POST deliberately rechecks the provider, so it can reject a match that was eligible when the page loaded. This safeguard remains unchanged. The UI previously retained the earlier eligibility and offered another snapshot retry, concealing that the page was no longer sufficient authority to take control.

After a snapshot validation rejection (HTTP422), team selection and **Take control** now disable. The error explains that eligibility changed and offers **Refresh match**, which rechecks details instead of repeating snapshot creation. A newly acquired match context resets selection/error state; the same cached context does not unlock an earlier rejected selection. Read-only details remain available when refresh returns an ineligible overview. Non-validation failures retain manual retry. There is no automatic polling/acquisition, stale fallback, snapshot reuse or freshness relaxation.

Validation executed:

- Production Python suite:153passed,zero skips,23.468s. New HTTP/cache-clock test loads an eligible page, expires its detail cache, rejects a stale snapshot POST without registry entry, returns ineligible details, then permits a new snapshot after a subsequent fresh document.
- Frontend:130passed in14files,zero skips,6.01s. Lint, production build and post-build typecheck passed.
- Existing offline actual-HTTP suite:16passed in4files,4.64s.
- `node scripts/browser_acceptance.mjs --offline --case=snapshot-eligibility-changed`: production Chrome360px PASS2.989s. Exactly one failed snapshot POST; no automatic reread/retry; both team options and control disabled; explicit refresh opens read-only details with no second POST; no overflow/external requests. Other browser cases were not rerun.
- `git diff --check` passed. Numerical/runtime backend code and fixture contracts unchanged; numerical/feasibility suite not rerun for this UI lifecycle change.

Files: `frontend/components/matches/match-overview.tsx`, `tests/production/test_live_overview.py`, `scripts/browser_acceptance.mjs`, this report and PROGRESS. Owner services8000/3000 untouched; isolated test services8105/3105 only. No dependencies, commit, push, deployment or phase advancement.

Targeted UI recovery gate PASS. Real selected match remains blocked until the provider supplies a supported fresh context. A successful real-live simulation is not claimed; existing public-release NO-GO remains.
