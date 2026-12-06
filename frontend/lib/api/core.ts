import type { Catalogue, ChangeItem, Lineup, MatchDetail, MatchListResponse, MatchSource, MatchSummary, RoleCode, Side, Snapshot, TacticsDraft, TeamTacticKey, ValidationResponse } from "@/types/api";
import type { Action, BackendFormation, ControlName, CoreSession, MatchContext, MatchState, TacticalConfig, TeamState, ValidationRequest } from "@/types/backend";
import { initials } from "@/lib/utils";
import { ApiError, request } from "./client";
import { array, boolean, date, decodeCatalog, decodeContext, decodeDemo, decodePlan, decodeStored, decodeValidation, malformed, nullable, number, object, string, strings } from "./contracts";

const controlNames: Record<TeamTacticKey, ControlName> = { mentality: "mentality", pressing: "pressing", defensive_line: "line", width: "width", tempo: "tempo", passing: "directness" };
const labels: Record<TeamTacticKey, string> = { mentality: "Mentality", pressing: "Pressing intensity", defensive_line: "Defensive line", width: "Attacking width", tempo: "Tempo", passing: "Directness" };
const controlLabels: Record<TeamTacticKey, string[]> = { mentality: ["Defensive", "Balanced", "Attacking"], pressing: ["Low", "Medium", "High"], defensive_line: ["Deep", "Medium", "High"], width: ["Narrow", "Balanced", "Wide"], tempo: ["Slow", "Normal", "Fast"], passing: ["Short", "Mixed", "Direct"] };
const actionLabels: Record<Action, string> = { hold_position: "Hold position", support_attack: "Support attack", get_forward: "Get forward", stay_wide: "Stay wide", move_inside: "Move inside" };
const teamRef = (t: TeamState) => ({ id: t.team_id, name: t.display_name, short_name: initials(t.display_name) });
const score = (s: number[]) => ({ home: s[0], away: s[1] });
const encode = encodeURIComponent;

/** Route identity carries source/resource separately; it is not a backend ID. */
export function matchKey(source: MatchSource, id: string) { return JSON.stringify([source, id]); }
function routeIdentity(key: string): unknown {
  // Next can deliver the encoded segment during client navigation. Decode the
  // outer JSON array once, never percent sequences inside an already parsed ID.
  return JSON.parse(/^%5b/i.test(key) ? decodeURIComponent(key) : key);
}
export function parseMatchKey(key: string): [MatchSource, string] {
  try {
    const a = routeIdentity(key);
    if (Array.isArray(a) && a.length === 2 && ["live", "historical", "demo"].includes(a[0]) && typeof a[1] === "string" && a[1].length > 0 && a[1].length <= 160) return a as [MatchSource, string];
  } catch { /* malformed route */ }
  throw new ApiError(400, "invalid_identifier", "Choose a match from Match Centre; this match link is invalid.");
}
export function sessionKey(source: MatchSource, resourceId: string, snapshotId: string, teamId: string) {
  return JSON.stringify(["session-v1", source, resourceId, snapshotId, teamId]);
}
export function parseSessionKey(key: string): [MatchSource, string, string, string] {
  try {
    const a = routeIdentity(key);
    if (Array.isArray(a) && a.length === 5 && a[0] === "session-v1") {
      const [source, resource] = parseMatchKey(JSON.stringify([a[1], a[2]]));
      if (a.slice(3).every((v) => typeof v === "string" && v.length > 0 && v.length <= 160)) return [source, resource, a[3], a[4]];
    }
  } catch { /* malformed route */ }
  throw new ApiError(400, "invalid_identifier", "Choose a match and team again; this sandbox link is invalid.");
}
function lineup(t: TeamState): Lineup {
  return { formation: t.starting_formation ?? t.original_plan.formation, formation_source: t.provenance.some((p) => p.category === "synthetic") ? "synthetic" : t.starting_formation ? "reported" : "inferred", lineup_status: "current", current_formation: t.current_formation, current_formation_status: t.current_formation_status,
    starting_formation: t.starting_formation, players: t.players.map((p) => ({ id: p.player_id, name: p.display_name, shirt_number: null, position: p.position, eligible_positions: p.eligible_positions })) };
}
function summary(source: MatchSource, id: string, s: MatchState): MatchSummary {
  return { id: matchKey(source, id), source, is_synthetic: source === "demo", competition: s.competition, home: teamRef(s.teams[0]), away: teamRef(s.teams[1]), score: score(s.score), minute: s.minute,
    status: source === "demo" ? "demo_checkpoint" : source === "historical" ? "replay_checkpoint" : s.period === "HT" ? "half_time" : "live", eligibility: { eligible: true, controllable_sides: ["home", "away"] } };
}
function detail(source: MatchSource, id: string, s: MatchState, context?: MatchContext): MatchDetail {
  const notes = [...s.missing_data, ...s.assumptions, ...s.provenance.map((p) => `${p.category}: ${p.field} — ${p.source_ref}${p.method ? ` (${p.method})` : ""}`),
    "Lineup shows the players on pitch at the checkpoint. Original starting XI and bench are not exposed by this API.",
    "Starting formation is distinct from unknown or assumed current formation. Editor slots are a model layout, not tracking data."];
  if (source === "historical") notes.push("Local-only replay; public packaging approval remains pending. Actual continuation is not available here.");
  if (context) notes.push(context.consistency, `Source update time: unknown. Provider cache fetched: ${context.provider_fetched_at ?? "unknown"}; age: ${context.provider_age_seconds ?? "unknown"} seconds. Local cache age: ${context.cache_age_seconds} seconds.`);
  if (source === "live") notes.push("Statistics are provider-reported at retrieval. Reported aggregate xG is display-only and is not simulation shot-quality evidence.");
  return { ...summary(source, id, s), checkpoint_minute: s.minute,
    stats: source === "live" && context?.reported_stats ? context.reported_stats : { possession: null, shots: { home: s.teams[0].evidence.shots, away: s.teams[1].evidence.shots }, shots_on_target: null, xg: null },
    lineups: { home: lineup(s.teams[0]), away: lineup(s.teams[1]) },
    provenance: { provider: s.source_provider, fetched_at: s.retrieved_at_utc, freshness: context?.provider_stale === true ? "stale" : "unknown", notes: [...new Set(notes)] } };
}
async function getState(source: MatchSource, id: string, signal?: AbortSignal) {
  if (source === "demo") {
    const d = await request(`/demo/scenarios/${encode(id)}`, { signal, decode: decodeDemo }) as ReturnType<typeof decodeDemo>;
    if (d.scenario_id !== id) malformed(); return { state: d.snapshot };
  }
  const c = await request(`/matches/${source}/${encode(id)}`, { signal, decode: decodeContext }) as MatchContext;
  if (source === "live" && c.match_id !== id) malformed();
  if (!c.eligible || !c.checkpoint) throw new ApiError(422, c.eligibility_code ?? "MATCH_NOT_ELIGIBLE", c.eligibility_reason ?? "This match cannot support intervention.");
  if (c.checkpoint.source_type !== source) malformed(); return { state: c.checkpoint, context: c };
}
export const coreMatches = {
  async list(source: MatchSource, signal?: AbortSignal): Promise<MatchListResponse> {
    if (source === "demo") {
      const ids = await request<string[]>("/demo/scenarios", { signal, decode: (v) => array(v).map((v) => { const s = object(v); const id = string(s.scenario_id); if (!["S02", "S04"].includes(id) || s.synthetic !== true) malformed(); string(s.title); number(s.minute, 0, 90); const ss = array(s.score); if (ss.length !== 2) malformed(); ss.forEach((v) => number(v, 0, 30)); return id; }) });
      if (new Set(ids).size !== ids.length || ids.length > 2) malformed();
      const matches = await Promise.all(ids.map(async (id) => summary(source, id, (await getState(source, id, signal)).state)));
      return { source, state: matches.length ? "ok" : "empty", matches, fetched_at: null, stale: false, coverage: "full" };
    }
    if (source === "historical") {
      return request<MatchListResponse>("/matches/historical", { signal, decode: (v) => {
        const h = object(v); const status = string(h.status); if (!["AVAILABLE", "HISTORICAL_BUNDLE_UNAVAILABLE"].includes(status)) malformed();
        const errors = array(h.errors).map((v) => { const e = object(v); string(e.code); return string(e.message); }); string(h.synthetic_fallback);
        const matches = array(h.scenarios).map((v): MatchSummary => {
          const s = object(v); const id = string(s.scenario_id); string(s.match_id); const names = strings(s.teams); const sc = array(s.score); if (names.length !== 2 || sc.length !== 2) malformed(); sc.forEach((v) => number(v, 0, 30));
          const usage = string(s.usage); if (usage !== "local-only; public deployment approval pending") malformed();
          return { id: matchKey(source, id), source, is_synthetic: false, competition: "Competition unavailable", home: { id: "", name: names[0], short_name: initials(names[0]) }, away: { id: "", name: names[1], short_name: initials(names[1]) }, score: score(sc as number[]), minute: number(s.minute, 0, 90), status: "replay_checkpoint", eligibility: { eligible: false, unchecked: true, controllable_sides: [], reason: "Retrieve checkpoint to verify eligibility" } };
        });
        if (status !== "AVAILABLE" && matches.length) malformed();
        return { source, state: matches.length ? "ok" : "replay_unavailable", matches, fetched_at: null, stale: false, coverage: matches.length ? "full" : "none", message: ["Local-only replay inventory. Public packaging remains unapproved.", ...errors, ...(!matches.length ? ["No permitted local replay bundle is installed. Synthetic demos remain separate."] : [])].join(" ") };
      } });
    }
    return request<MatchListResponse>("/matches/live", { signal, decode: (v) => {
      const l = object(v); const status = string(l.status); const available = boolean(l.provider_available); boolean(l.partial); boolean(l.cache_stale);
      const matches = array(l.fixtures).map((v): MatchSummary => {
        const f = object(v); const id = string(f.match_id); if (f.provider_match_id !== id) malformed();
        const team = (v: unknown) => { const t = object(v); const name = string(t.name); return { id: string(t.id), name, short_name: initials(name) }; };
        const sc = array(f.score); if (sc.length !== 2) malformed(); sc.forEach((v) => number(v, 0, 30)); const clock = object(f.clock);
        if (!["started", "halftime"].includes(string(f.status))) malformed();
        // Discovery describes reported fixtures, including extra time. Its clock
        // is not a validated regulation-only simulation checkpoint.
        const minute = number(clock.minute);
        const period = clock.period === undefined || clock.period === null ? null : string(clock.period);
        const extraTime = period === "ET" || period === "ET1" || period === "ET2";
        const unsupported = minute > 90 || (period !== null && !["1H", "HT", "2H"].includes(period));
        const reason = extraTime ? "Extra time is not supported by the regulation-only simulator."
          : unsupported ? "The reported clock or period is outside supported regulation play."
          : "Eligibility is checked on selection";
        return { id: matchKey(source, id), source, is_synthetic: false, competition: nullable(f.competition, string) ?? "Competition unavailable", home: team(f.home_team), away: team(f.away_team), score: score(sc as number[]), minute, status: f.status === "halftime" ? "half_time" : "live", eligibility: { eligible: false, unchecked: !unsupported, controllable_sides: [], reason } };
      });
      if (!available && matches.length) malformed();
      const limitations = l.limitations === undefined ? [] : strings(l.limitations);
      return { source, state: !available ? "provider_unavailable" : matches.length ? "ok" : "empty", matches, fetched_at: l.retrieved_at_utc === undefined ? null : date(l.retrieved_at_utc), stale: l.cache_stale as boolean, coverage: "partial", message: [status, l.message === undefined ? "" : string(l.message), ...limitations, !matches.length && available ? "No live matches verified in this bounded scan; this is not a complete live inventory." : ""].filter(Boolean).join(" ") };
    } });
  },
  async get(key: string, signal?: AbortSignal): Promise<MatchDetail> {
    const [source, id] = parseMatchKey(key);
    if (source === "live") {
      const c = await request(`/matches/live/${encode(id)}`, { signal, decode: decodeContext }) as MatchContext;
      if (c.match_id !== id) malformed();
      if (c.checkpoint && c.checkpoint.source_type !== "live") malformed();
      if (c.eligible && c.checkpoint) return detail(source, id, c.checkpoint, c);
      const o = c.overview;
      if (!o) throw new ApiError(422, c.eligibility_code ?? "MATCH_NOT_ELIGIBLE", c.eligibility_reason ?? "Match details unavailable.");
      const team = (t: typeof o.teams[number]) => ({ id: t.team_id, name: t.name, short_name: initials(t.name) });
      return { id: key, source, is_synthetic: false, competition: "Competition unavailable", home: team(o.teams[0]), away: team(o.teams[1]),
        score: score(o.score), minute: o.minute, status: "live", checkpoint_minute: o.minute, reported_clock: o.clock_display,
        eligibility: { eligible: false, controllable_sides: [], reason: c.eligibility_reason ?? "Simulation unavailable for this reported state." },
        stats: c.reported_stats ?? { possession: null, shots: null, shots_on_target: null, xg: null }, lineups: { home: null, away: null },
        reported_starting_players: { home: o.teams[0].starting_players, away: o.teams[1].starting_players }, context_unavailable: true,
        provenance: { provider: "pitchapi", fetched_at: c.retrieved_at_utc, freshness: c.provider_stale === true ? "stale" : "unknown",
          notes: ["Read-only provider report; not a validated simulation checkpoint. Score, clock and player lists may be outdated or inconsistent.", "Player lists are confirmed starting lineups, not verified current players or positions.", c.consistency,
            `Provider cache fetched: ${c.provider_fetched_at ?? "unknown"}; source update time unknown.`, "Statistics are provider-reported; aggregate xG is display-only, not simulation shot-quality evidence."] } };
    }
    const s = await getState(source, id, signal); return detail(source, id, s.state, s.context);
  },
};

export function toDraft(plan: TacticalConfig): TacticsDraft {
  return { formation: plan.formation, assignments: Object.fromEntries(plan.assignments.map((a) => [String(a.slot), a.player_id])),
    team: Object.fromEntries(Object.entries(controlNames).map(([ui, wire]) => [ui, String(plan.tactics[wire])])) as TacticsDraft["team"],
    player_instructions: Object.fromEntries(plan.instructions.map((i) => [i.player_id, { action: i.action }])) };
}
export function toPlan(draft: TacticsDraft): TacticalConfig {
  const tactics = Object.fromEntries(Object.entries(controlNames).map(([ui, wire]) => { const v = draft.team[ui as TeamTacticKey]; if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(v)) throw new ApiError(422, "invalid_tactics", "Tactical controls must be numeric values from 0 to 1."); return [wire, Number(v)]; })) as TacticalConfig["tactics"];
  const plan = { formation: draft.formation as BackendFormation, assignments: Object.entries(draft.assignments).map(([slot, player_id]) => ({ slot: /^\d+$/.test(slot) ? Number(slot) : NaN, player_id })).sort((a, b) => a.slot - b.slot), tactics,
    instructions: Object.entries(draft.player_instructions).flatMap(([player_id, values]) => { if (Object.keys(values).some((k) => k !== "action")) throw new ApiError(422, "invalid_tactics", "Only one backend-supported action per player is available."); return values.action ? [{ player_id, action: values.action as Action }] : []; }) };
  return decodePlan(plan);
}
export function toSnapshot(source: MatchSource, resourceId: string, state: MatchState, teamId: string, created: string | null, expires: string | null, hash: string | null, context?: MatchContext): Snapshot {
  const index = state.teams.findIndex((t) => t.team_id === teamId); if (index < 0) throw new ApiError(422, "unknown_controlled_team", "Choose one of the two participating teams.");
  const own = state.teams[index]; const opponent = state.teams[1 - index]; const match = detail(source, resourceId, state, context);
  return { id: sessionKey(source, resourceId, state.snapshot_id, teamId), match_id: match.id, is_synthetic: source === "demo", source, competition: state.competition,
    created_at: created, expires_at: expires, home: match.home, away: match.away, controlled_side: index === 0 ? "home" : "away", checkpoint: { minute: state.minute, remaining_minutes: state.remaining_minutes, score: score(state.score) },
    squad: lineup(own).players, original_tactics: toDraft(own.original_plan), opposition: { formation: opponent.original_plan.formation, summary: Object.entries(opponent.original_plan.tactics).map(([label, value]) => ({ label, value: String(value) })), assumptions: ["Fixed model policy, not verified current tactics.", ...state.assumptions] },
    data_quality: { observed: state.provenance.filter((p) => p.category === "observed").map((p) => `${p.field}: ${p.source_ref}`), derived: state.provenance.filter((p) => p.category === "derived").map((p) => `${p.field}: ${p.source_ref}`), assumed: [...state.assumptions, ...state.provenance.filter((p) => p.category === "synthetic").map((p) => `Synthetic: ${p.source_ref}`)], unknown: state.missing_data },
    core: { state, controlled_team_id: teamId, source_id: resourceId, snapshot_id: state.snapshot_id, content_hash: hash, model_version: "xicraft-experimental-v1" } };
}
export const coreSnapshots = {
  async create(matchId: string, side: Side, signal?: AbortSignal, expectedTeamId?: string): Promise<Snapshot> {
    const [source, id] = parseMatchKey(matchId);
    if (side !== "home" && side !== "away") throw new ApiError(422, "unknown_controlled_team", "Choose a participating team.");
    if (source === "demo") { const { state } = await getState(source, id, signal); const team = state.teams[side === "home" ? 0 : 1].team_id; if (expectedTeamId && expectedTeamId !== team) malformed(); return toSnapshot(source, id, state, team, null, null, null); }
    const s = await request(`/matches/${source}/${encode(id)}/snapshot`, { method: "POST", body: {}, signal, decode: decodeStored }) as ReturnType<typeof decodeStored>;
    if (s.checkpoint.source_type !== source || (source === "live" && s.context.match_id !== id)) malformed();
    if (expectedTeamId && s.checkpoint.teams[side === "home" ? 0 : 1].team_id !== expectedTeamId) malformed();
    return toSnapshot(source, id, s.checkpoint, s.checkpoint.teams[side === "home" ? 0 : 1].team_id, s.created_at_utc, s.expires_at_utc, s.content_hash, s.context);
  },
  async get(key: string, signal?: AbortSignal): Promise<Snapshot> {
    const [source, resourceId, snapshotId, teamId] = parseSessionKey(key);
    if (source === "demo") { const { state } = await getState(source, resourceId, signal); if (state.snapshot_id !== snapshotId) malformed(); return toSnapshot(source, resourceId, state, teamId, null, null, null); }
    const s = await request(`/snapshots/${encode(snapshotId)}`, { signal, decode: decodeStored }) as ReturnType<typeof decodeStored>;
    if (s.snapshot_id !== snapshotId || s.checkpoint.source_type !== source || (source === "live" && s.checkpoint.provider_match_id !== resourceId)) malformed();
    if (source === "historical") {
      // StoredSnapshot has no scenario_id. Resolve the local resource to verify
      // the route association without any live acquisition or snapshot mutation.
      const replay = await getState(source, resourceId, signal);
      if (replay.state.provider_match_id !== s.checkpoint.provider_match_id) malformed();
    }
    return toSnapshot(source, resourceId, s.checkpoint, teamId, s.created_at_utc, s.expires_at_utc, s.content_hash, s.context);
  },
};
export const coreCatalogue = {
  async get(signal?: AbortSignal): Promise<Catalogue> {
    const c = await request("/catalog/tactics", { signal, decode: decodeCatalog }) as ReturnType<typeof decodeCatalog>;
    const groups: Record<RoleCode, "GK" | "DEF" | "MID" | "FWD"> = { GK: "GK", CB: "DEF", FB: "DEF", WB: "DEF", DM: "MID", CM: "MID", AM: "MID", W: "FWD", ST: "FWD" };
    return { backend: true, version: c.model_version, formations: c.formations.map((f) => ({ id: f.formation_id, name: f.name, slots: f.slots.map((s) => ({ id: String(s.slot), role: s.role, label: `${s.role} ${s.slot}`, x: s.x * 100, y: s.y * 100 })) })),
      team_tactics: (Object.keys(controlNames) as TeamTacticKey[]).map((key) => { const t = c.team_controls.find((t) => t.name === controlNames[key])!; return { key, label: labels[key], description: "Bounded model control; original value is preserved until edited.", control: "ordinal", options: t.suggested_options.map((value, i) => ({ value: String(value), label: controlLabels[key][i] ?? String(value), description: `${labels[key]}: model value ${value}. This is a modelling assumption, not an observed tactic.` })) }; }),
      role_groups: groups, player_instructions: Object.fromEntries(c.player_instructions.map((i) => [i.role, [{ key: "action", label: "Player action", default: "hold_position", options: i.actions.map((a) => ({ value: a, label: actionLabels[a], description: "Role-compatible model action; all changes are manual." })) }]])) as Catalogue["player_instructions"] };
  },
};
export function validationBody(session: CoreSession, draft: TacticsDraft): ValidationRequest {
  const alternative = toPlan(draft);
  return session.state.source_type === "synthetic" ? { snapshot: session.state, controlled_team_id: session.controlled_team_id, alternative } : { snapshot_id: session.snapshot_id, controlled_team_id: session.controlled_team_id, alternative };
}
export function planChanges(original: TacticsDraft, draft: TacticsDraft): ChangeItem[] {
  const result: ChangeItem[] = [];
  if (original.formation !== draft.formation) result.push({ kind: "formation", label: "Formation", from: original.formation, to: draft.formation });
  for (const key of Object.keys(labels) as TeamTacticKey[]) if (original.team[key] !== draft.team[key]) result.push({ kind: "team_tactic", label: labels[key], from: original.team[key], to: draft.team[key] });
  for (const [slot, id] of Object.entries(draft.assignments)) if (original.assignments[slot] !== id) result.push({ kind: "assignment", label: `Slot ${slot}`, from: original.assignments[slot] ?? "Unassigned", to: id });
  for (const id of new Set([...Object.keys(original.player_instructions), ...Object.keys(draft.player_instructions)])) {
    const before = original.player_instructions[id]?.action ?? "hold_position"; const after = draft.player_instructions[id]?.action ?? "hold_position";
    if (before !== after) result.push({ kind: "player_instruction", label: id, from: before, to: after });
  }
  return result;
}
export async function coreValidate(snapshot: Snapshot, draft: TacticsDraft, signal?: AbortSignal): Promise<ValidationResponse> {
  if (!snapshot.core) throw new ApiError(400, "invalid_session", "Choose a team and checkpoint again.");
  const r = await request("/simulations/validate", { method: "POST", body: validationBody(snapshot.core, draft), signal, decode: decodeValidation }) as ReturnType<typeof decodeValidation>;
  return { valid: r.valid, errors: r.errors.map((e) => ({ field: e.location.join("."), code: e.code, message: e.message })), warnings: r.warnings.map((message) => ({ field: "", code: "backend_warning", message })), changes: planChanges(snapshot.original_tactics, draft) };
}
