/** Structural decoding for fields the core UI consumes. Domain legality remains
 * authoritative in /simulations/validate; these checks prevent unsafe rendering. */
import type { DemoScenario, MatchContext, MatchState, StoredSnapshot, TacticalConfig, TacticsCatalog, ValidationResult } from "@/types/backend";
import { BACKEND_FORMATIONS } from "@/types/backend";
import { ApiError } from "./client";

export function malformed(): never { throw new ApiError(502, "invalid_response", "The service returned an unsupported or inconsistent response. Retry or choose another match."); }
export function object(v: unknown): Record<string, unknown> { if (!v || typeof v !== "object" || Array.isArray(v)) return malformed(); return v as Record<string, unknown>; }
export function array(v: unknown): unknown[] { if (!Array.isArray(v)) return malformed(); return v; }
export function string(v: unknown): string { if (typeof v !== "string" || !v.trim() || v.length > 2000) return malformed(); return v; }
export function number(v: unknown, min = 0, max = Infinity): number { if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) return malformed(); return v; }
export function boolean(v: unknown): boolean { if (typeof v !== "boolean") return malformed(); return v; }
export function strings(v: unknown): string[] { return array(v).map(string); }
export function nullable<T>(v: unknown, parse: (v: unknown) => T): T | null { return v === null ? null : parse(v); }
export function date(v: unknown): string { const s = string(v); if (!/([zZ]|[+-]\d\d:\d\d)$/.test(s) || !Number.isFinite(Date.parse(s))) return malformed(); return s; }
function oneOf(v: unknown, options: readonly string[]) { const s = string(v); if (!options.includes(s)) return malformed(); return s; }
export const roles = ["GK", "CB", "FB", "WB", "DM", "CM", "AM", "W", "ST"] as const;
export const controls = ["mentality", "pressing", "line", "width", "tempo", "directness"] as const;
const formations = BACKEND_FORMATIONS;
const actions = ["hold_position", "support_attack", "get_forward", "stay_wide", "move_inside"];
function unique(v: unknown[], count?: number) { if ((count !== undefined && v.length !== count) || new Set(v).size !== v.length) malformed(); }
function provenance(v: unknown) {
  for (const value of array(v)) {
    const p = object(value); string(p.field); oneOf(p.category, ["synthetic", "observed", "assumed", "derived", "unknown"]);
    string(p.source_ref); strings(p.evidence_ids); nullable(p.method, string);
  }
}
export function freezeState<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freezeState);
    Object.freeze(value);
  }
  return value;
}
export function decodePlan(v: unknown): TacticalConfig {
  const p = object(v); oneOf(p.formation, formations);
  const a = array(p.assignments).map((v) => { const a = object(v); const slot = number(a.slot, 0, 10); if (!Number.isInteger(slot)) malformed(); return { slot, player_id: string(a.player_id) }; });
  unique(a.map((a) => a.slot), 11); unique(a.map((a) => a.player_id), 11);
  const t = object(p.tactics); for (const k of controls) number(t[k], 0, 1);
  const instructions = array(p.instructions).map((v) => { const i = object(v); string(i.player_id); oneOf(i.action, actions); return i.player_id; });
  unique(instructions); if (instructions.length > 11) malformed();
  return v as TacticalConfig;
}
export function decodeState(v: unknown): MatchState {
  const s = object(v); string(s.snapshot_id); if (s.schema_version !== "matchstate-v1") malformed();
  oneOf(s.source_type, ["synthetic", "live", "historical"]); oneOf(s.source_provider, ["xicraft-synthetic", "pitchapi"]);
  nullable(s.provider_match_id, string); string(s.competition); oneOf(s.match_status, ["in_play", "halftime"]); oneOf(s.period, ["1H", "HT", "2H"]);
  if (s.source_type === "synthetic" ? s.source_provider !== "xicraft-synthetic" || s.provider_match_id !== null : s.source_provider !== "pitchapi" || typeof s.provider_match_id !== "string") malformed();
  const minute = number(s.minute, 0, 90); if (number(s.remaining_minutes, 0, 90) !== 90 - minute) malformed();
  const score = array(s.score); if (score.length !== 2) malformed(); score.forEach((v) => { if (!Number.isInteger(number(v, 0, 30))) malformed(); });
  const teams = array(s.teams); if (teams.length !== 2) malformed();
  const teamIds: string[] = []; const allPlayers: string[] = [];
  teams.forEach((v, index) => {
    const t = object(v); teamIds.push(string(t.team_id)); string(t.display_name); if (t.score !== score[index]) malformed();
    const players = array(t.players); if (players.length !== 11) malformed();
    const ids = players.map((v) => { const p = object(v); string(p.display_name); oneOf(p.position, roles); strings(p.eligible_positions).forEach((v) => oneOf(v, roles)); provenance(p.provenance); return string(p.player_id); });
    unique(ids, 11); allPlayers.push(...ids);
    const plan = decodePlan(t.original_plan); if (plan.assignments.some((a) => !ids.includes(a.player_id)) || plan.instructions.some((i) => !ids.includes(i.player_id))) malformed();
    nullable(t.starting_formation, (v) => oneOf(v, formations)); nullable(t.current_formation, (v) => oneOf(v, formations)); oneOf(t.current_formation_status, ["assumed", "unknown"]);
    if ((t.current_formation === null) !== (t.current_formation_status === "unknown")) malformed();
    const e = object(t.evidence); nullable(e.shots, number); nullable(e.quality_sum, number); nullable(e.shots_with_quality, number); oneOf(e.category, ["synthetic", "checkpoint"]);
    const p = object(t.profile); number(p.defensive_width, 0, 1); number(p.counter_threat, 0, 1); oneOf(p.status, ["assumed", "synthetic"]); provenance(t.provenance);
  });
  unique(teamIds, 2); unique(allPlayers, 22);
  nullable(s.source_updated_at_utc, date); nullable(s.retrieved_at_utc, date); provenance(s.provenance); strings(s.missing_data); strings(s.assumptions);
  return freezeState(v as MatchState);
}
export function decodeDemo(v: unknown): DemoScenario {
  const d = object(v); oneOf(d.scenario_id, ["S02", "S04"]); string(d.title); if (d.synthetic !== true) malformed();
  const s = decodeState(d.snapshot); if (s.source_type !== "synthetic" || s.source_provider !== "xicraft-synthetic" || s.provider_match_id !== null) malformed();
  if (!s.teams.some((t) => t.team_id === string(d.suggested_controlled_team_id))) malformed(); decodePlan(d.suggested_alternative);
  return v as DemoScenario;
}
export function decodeContext(v: unknown): MatchContext {
  const c = object(v); const id = string(c.match_id); boolean(c.eligible); nullable(c.eligibility_code, string); nullable(c.eligibility_reason, string);
  const s = nullable(c.checkpoint, decodeState); if (c.eligible && !s) malformed(); if (s && (s.source_type === "synthetic" || s.provider_match_id !== id)) malformed();
  date(c.retrieved_at_utc); number(c.cache_age_seconds); nullable(c.provider_fetched_at, date); nullable(c.provider_age_seconds, number); nullable(c.provider_stale, boolean);
  if (c.source_updated_at_utc !== null) malformed(); nullable(c.raw_clock, string); string(c.consistency);
  if (c.reported_stats !== undefined && c.reported_stats !== null) {
    const stats = object(c.reported_stats);
    for (const [key, max, integer] of [["possession", 100, false], ["shots", 2000, true], ["shots_on_target", 2000, true], ["xg", 200, false]] as const) {
      const pair = object(stats[key]);
      for (const side of ["home", "away"] as const) nullable(pair[side], (v) => {
        const n = number(v, 0, max); if (integer && !Number.isInteger(n)) malformed(); return n;
      });
    }
  }
  if (c.overview !== undefined && c.overview !== null) {
    const o = object(c.overview); const teams = array(o.teams); if (teams.length !== 2) malformed();
    unique(teams.map((v) => {
      const t = object(v); string(t.name); const ps = array(t.starting_players);
      if (ps.length !== 0 && ps.length !== 11) malformed();
      unique(ps.map((v) => { const p = object(v); string(p.name); return string(p.player_id); }));
      return string(t.team_id);
    }));
    const sc = array(o.score); if (sc.length !== 2) malformed(); sc.forEach((v) => { number(v, 0, 30); if (!Number.isInteger(v)) malformed(); });
    number(o.minute, 0, 120); if (!Number.isInteger(o.minute)) malformed(); string(o.clock_display);
  }
  return v as MatchContext;
}
export function decodeStored(v: unknown): StoredSnapshot {
  const s = object(v); const id = string(s.snapshot_id); const state = decodeState(s.checkpoint); const c = decodeContext(s.context);
  if (state.snapshot_id !== id || !c.eligible || JSON.stringify(c.checkpoint) !== JSON.stringify(s.checkpoint)) malformed();
  date(s.created_at_utc); date(s.expires_at_utc); if (Date.parse(s.expires_at_utc as string) <= Date.parse(s.created_at_utc as string)) malformed();
  if (!/^[a-f0-9]{64}$/.test(string(s.content_hash))) malformed(); string(s.normalizer_version);
  return v as StoredSnapshot;
}
export function decodeCatalog(v: unknown): TacticsCatalog {
  const c = object(v); string(c.model_version); const fs = array(c.formations);
  const ids = fs.map((v) => string(object(v).formation_id)); unique(ids);
  // Keep existing sessions usable until the owner restarts an older backend.
  // The original catalogue must be complete; only the known extension is optional.
  const original = formations.filter((f) => f !== "3-4-2-1");
  if (ids.length < original.length || ids.length > formations.length || original.some((f) => !ids.includes(f))) malformed();
  for (const v of fs) {
    const f = object(v); oneOf(f.formation_id, formations); string(f.name);
    const slots = array(f.slots); unique(slots.map((v) => number(object(v).slot, 0, 10)), 11);
    for (const v of slots) { const s = object(v); if (!Number.isInteger(s.slot)) malformed(); oneOf(s.role, roles); strings(s.eligible_player_roles).forEach((v) => oneOf(v, roles)); number(s.x, 0, 1); number(s.y, 0, 1); }
  }
  const cs = array(c.team_controls); unique(cs.map((v) => oneOf(object(v).name, controls)), 6);
  for (const v of cs) { const t = object(v); number(t.minimum, 0, 1); number(t.maximum, 0, 1); number(t.neutral, 0, 1); const opts = array(t.suggested_options); if (!opts.length) malformed(); opts.forEach((v) => number(v, 0, 1)); }
  const instructions = array(c.player_instructions); unique(instructions.map((v) => oneOf(object(v).role, roles)), roles.length);
  for (const v of instructions) { const opts = strings(object(v).actions); if (!opts.length) malformed(); opts.forEach((v) => oneOf(v, actions)); }
  strings(c.constraints); string(c.coordinate_status); return v as TacticsCatalog;
}
export function decodeValidation(v: unknown): ValidationResult {
  const r = object(v); boolean(r.valid); strings(r.warnings);
  array(r.errors).forEach((v) => { const e = object(v); array(e.location).forEach((v) => typeof v === "number" ? number(v) : string(v)); string(e.code); string(e.message); });
  return v as ValidationResult;
}
