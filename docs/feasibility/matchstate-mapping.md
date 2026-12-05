# Unified MatchState: preliminary Phase 0B contract

Version proposal: `matchstate-0b-draft-1`. No production schema or backend implemented. Historical paths below were observed in pinned files. **No actual Apify sports response exists:** every Apify cell is UNVERIFIED or explicitly D (documentation only), not a fabricated actual path. Successful metadata requests do not verify match output.

M = metadata match row; E = events array filtered to the checkpoint; L = lineup file. Each field carries classification observed/derived/assumed/unknown, source reference, evidence IDs, units/coverage and quality warnings. Tactical inference is a derived subtype with its method stated. Do not collapse unavailable into zero or an empty verified event history.

| Unified field | Type / requiredness | Actual Apify path | Actual historical path | Transformation / constraints / missing policy | Classification |
|---|---|---|---|---|---|
| snapshot_id | string, required | UNVERIFIED; internal | internal | New immutable identity; bind to content hash and selected cutoff | derived |
| snapshot_hash | SHA-256, required | internal | internal projection | Canonical permitted checkpoint content only; source-byte manifest separate | derived |
| schema_version | string, required | internal | internal | Explicit normalizer/contract version | derived |
| source_type | live or historical, required | live only after validation | historical | No historical response labeled live | observed transport |
| provider / provider_match_id | strings, required | UNVERIFIED; D $.id | M.match_id (integer) | Namespace IDs; reject missing/duplicate match | observed + normalized |
| competition | ID/name, required | UNVERIFIED; D tournamentId/uniqueTournamentId | M.competition.competition_id/name | Preserve competition/season identity; no guessed league | observed |
| teams | two ID/name/side entries, required | UNVERIFIED; D homeTeamId/homeTeam and away equivalents | M.home_team.home_team_id/name; away equivalents | Two distinct teams; controlled side must be one | observed |
| kickoff | UTC/date context, required when known | UNVERIFIED; D startTimestamp/startTime | M.match_date / kick_off | Timezone must be verified, not invented; historical clock independent | observed/unknown timezone |
| match_status | closed enum, required | UNVERIFIED; D statusType/statusDescription | M.match_status excluded; prefix Half End -> historical_checkpoint | Map provider state explicitly; reject unsupported phases | observed/derived |
| period / phase | enum, required for simulation | UNVERIFIED | E[].period; type.name Half End | Period-aware cutoff; never infer solely from kickoff wall time | observed/derived |
| intervention_clock | value/unit/granularity, required | UNVERIFIED; D liveMinute/liveMinuteText | E[].timestamp/minute/second/index | Preserve source granularity/added time; reject unknown or inconsistent clock; no invented elapsed field | observed/derived |
| score.home/away | nonnegative ints, required | UNVERIFIED; D homeScore/awayScore | E[type=Shot].shot.outcome.name; E[type=Own Goal Against].team.id | Prefix-only reconstruction; no double-count Own Goal For; missing coverage blocks | observed/derived |
| starting_formations | per-team string or null, editor eligibility gate | UNVERIFIED; D homeFormation/awayFormation | E[type=Starting XI].tactics.formation | Normalize numeric formation notation; label reported starting only; missing shape requires explicit supported assumption or block | observed |
| verified_current_formations | nullable with timestamp/evidence | UNVERIFIED | No verified continuous-current field; Tactical Shift is event report | null unless genuinely verified; last recorded shape can be labeled inference, not verified | unknown/derived inference |
| starting_lineups | 11 player IDs per team, required | UNVERIFIED; D lineups + lineupsConfirmed | E[type=Starting XI].tactics.lineup[].player.id/name | Confirmed XI required; no predicted starters; ignore L.positions/cards for prefix construction | observed |
| current_on_pitch | per-team player set, required | UNVERIFIED | prefix Starting XI + substitution/dismissal events | Replay complete, ordered, deduplicated history; reject unsupported non-11v11 and uncertainty | derived |
| player_roles | per-player role or unknown; editor gate | UNVERIFIED; D lineup position claim | E[].tactics.lineup[].position.id/name; event.position | Starting/event role is not verified current role; do not fabricate attributes; unknown may block role edit | observed/unknown/derived inference |
| substitutes / removed | ID sets, required status distinction | UNVERIFIED | E[type=Substitution].player.id and substitution.replacement.id; L roster only cross-check | Starting XI, bench, subbed-out and uncertain status separate; no re-entry | observed/derived |
| substitutions | typed incidents with IDs/order, completeness required | UNVERIFIED; D incidents[] | E[type=Substitution].id/index/period/timestamp/player.id/substitution.replacement.id | Out must be active; in must be valid unused team player; duplicate identical ID idempotent | observed/derived |
| dismissals | typed incidents/counts, completeness required | UNVERIFIED | E[].foul_committed.card.name or bad_behaviour.card.name + player.id | Red Card/Second Yellow; bench-card vs on-pitch semantics must be known; reject ambiguity | observed/derived |
| checkpoint_statistics | metric map with nullability/coverage, optional to contract | UNVERIFIED; D statistics[].period/groups[].statisticsItems[] | E Shot: shot.statsbomb_xg; Pass: pass.outcome; possession/possession_team | Units goals/shot/pass counts; aggregate prefix only; no time-possession % inferred from sequence count | observed/derived |
| xG | optional numeric metric | UNVERIFIED | E[type=Shot].shot.statsbomb_xg | finite [0,1] per shot; retain coverage and external model provenance warning | observed external estimate |
| retrieved_at_utc | ISO timestamp, required envelope | locally recorded request completion | local acquisition UTC | Collection time is not source freshness or historical event time | observed transport |
| source_updated_at_utc | ISO or null, optional | UNVERIFIED; no verified field | M.last_updated is post-match: exclude from checkpoint features | Null means unknown freshness; keep acquisition audit separate from as-of features | observed/unknown |
| field_provenance | map, required | no actual mapping yet | source revision, E[].id/index plus permitted fields | Reference source, period/time, derivation, category and coverage per field | derived audit |
| data_quality | structured flags, required | UNVERIFIED | coverage/count/order validations | eligibility separate from model quality and freshness; fail closed for required gaps | derived |
| modelling_assumptions | string/typed list, required | explicit only | explicit only | Neutral priors and tactical intent are not observed player/team facts; no calibration claim | assumed |

## Common minimum and quality levels (proposal, not verified cross-source intersection)
Identity, two teams, supported status/period/clock, current score, confirmed starting lineups, complete relevant player-change state, role-compatible on-pitch sets, retrieval/provenance and an immutable cutoff are required for the player editor. Unknown current formation can remain unknown; it cannot be falsely displayed as verified. Starting defaults must be evidence-backed or transparently inferred with eligibility rules approved in 0C.

- Q0: discovery/display only; no valid player snapshot or no permission. Simulation disabled with reasons.
- Q1: valid checkpoint/player state; stats absent or sparse. Any numerical prior would be an explicit assumption requiring 0C evidence and owner approval, not a silently learned forecast.
- Q2: Q1 plus verified prefix shots/chance-quality coverage. Historical primary meets the inspected technical field subset, subject to rights; live Q2 is unverified.

These levels cannot be used to downgrade P0. Both modes must still meet approved behavior; unresolved live baseline features require an explicit decision. Historical xG must not become an implicit live dependency.

## Sanitized example: entirely SYNTHETIC
This illustrates shape and missing-data semantics, not a provider response or a simulation result. Omitted player expansion is notation; this is not a runnable fixture.
```json
{
  "snapshot_id": "synthetic-example-only",
  "schema_version": "matchstate-0b-draft-1",
  "source_type": "live",
  "provider": "synthetic",
  "provider_match_id": "synthetic-match-1",
  "competition": {"id":"synthetic-league","name":"Synthetic League"},
  "teams": [{"id":"home","name":"Synthetic Home","side":"home"},
            {"id":"away","name":"Synthetic Away","side":"away"}],
  "match_status": "in_play", "period": 1,
  "intervention_clock": {"minute":30,"granularity":"minute","added_time":null},
  "score": {"home":0,"away":0},
  "starting_formations": {"home":"4-3-3","away":"4-4-2"},
  "verified_current_formations": null,
  "current_on_pitch": null,
  "player_roles": null,
  "substitutions": null, "dismissals": null,
  "checkpoint_statistics": {"shots":{"home":0,"away":null}},
  "retrieved_at_utc":"2000-01-01T00:00:00Z",
  "source_updated_at_utc":null,
  "field_provenance":{"score":{"category":"observed","source_ref":"synthetic"},
                      "current_on_pitch":{"category":"unknown"}},
  "data_quality":{"level":"Q0","simulation_eligible":false,
                  "reason":"Current players/incident completeness unavailable"},
  "modelling_assumptions":[]
}
```
No false valid snapshot hash is supplied for this incomplete draft. The observed synthetic home zero and unknown away shots are distinct. A real eligible snapshot must contain all required player sets and validated content/hash; this example deliberately demonstrates rejection of missing lineup data.

## Immutability, freshness and AI separation
Historical research projection is not a production MatchState serializer. A future implementation must freeze typed values recursively, validate the complete contract and bind runs to server-owned snapshot references. Canonical semantic hash excludes entire raw-file hashes, subsequent source updates, final metadata and retrieval-only audit changes. Keep immutable acquisition audit references separately; do not leak future-containing raw payload hashes or paths into AI/engine inputs. A new real-world retrieval creates a new candidate branch; old snapshots are untouched. Grounded AI receives only separately permitted evidence summaries plus authoritative engine outputs, never unrestricted raw source records.

Sources: [Zen build/input specification](https://api.apify.com/v2/acts/zen-studio~sofascore-scraper/builds/default) (metadata observed; output behavior untested); [StatsBomb pinned event source](https://github.com/hudl/open-data/blob/4b73468fc5b0f1950f9f66fada70ad3a4f9327cb/data/events/3857284.json) and official specs linked in [historical-fixture-selection.md](historical-fixture-selection.md). Alternative provider docs are inventoried separately; no alternative actual-response paths are claimed.
