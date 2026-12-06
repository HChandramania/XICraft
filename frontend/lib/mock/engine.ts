/**
 * MOCK BACKEND — a small, deterministic stand-in for the FastAPI numerical
 * engine. It exists so the frontend can be developed and demonstrated before
 * the real contracts are wired. It runs only inside the mock route handler
 * (app/api/mock), never in UI components: the frontend itself performs no
 * outcome modelling.
 */
import type {
  AIAnalysis,
  ChangeItem,
  ForAgainst,
  RoleCode,
  RuleEffect,
  ScenarioResult,
  SensitivityClass,
  SimulationResult,
  Snapshot,
  TacticsDraft,
  TeamTacticKey,
  TimelineEvent,
  ValidationIssue,
  ValidationResponse,
} from "@/types/api";
import { CATALOGUE } from "./catalogue";
import { DEMO_MATCHES, TEAMS } from "./fixtures";

export const MODEL_VERSION = "mock-engine-0.3 (synthetic)";
const SNAPSHOT_TTL_MS = 2 * 60 * 60 * 1000;
const RUNS = 2000;

/* --------------------------------------------------------------- RNG */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function poisson(lambda: number, rnd: () => number) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rnd();
  } while (p > L);
  return k - 1;
}

/* ----------------------------------------------------------- Snapshots */

export class MockError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function createSnapshot(matchId: string, side: "home" | "away", now = Date.now()): Snapshot {
  const m = DEMO_MATCHES.find((x) => x.id === matchId);
  if (!m) throw new MockError(404, "match_not_found", "Match not found.");
  if (!m.eligible) throw new MockError(409, "match_ineligible", m.reason ?? "This match is not eligible for control.");
  const id = `snap.${matchId}.${side}.${now.toString(36)}`;
  return buildSnapshot(id, matchId, side, now);
}

export function getSnapshot(id: string, now = Date.now()): Snapshot {
  const parts = id.split(".");
  if (parts.length !== 4 || parts[0] !== "snap") throw new MockError(404, "snapshot_not_found", "Snapshot not found.");
  const [, matchId, side, created] = parts as [string, string, string, string];
  if (side !== "home" && side !== "away") throw new MockError(404, "snapshot_not_found", "Snapshot not found.");
  const createdAt = parseInt(created, 36);
  if (!Number.isFinite(createdAt)) throw new MockError(404, "snapshot_not_found", "Snapshot not found.");
  if (now - createdAt > SNAPSHOT_TTL_MS)
    throw new MockError(410, "snapshot_expired", "This snapshot has expired. Create a new one from the match overview.");
  return buildSnapshot(id, matchId, side, createdAt);
}

function buildSnapshot(id: string, matchId: string, side: "home" | "away", createdAt: number): Snapshot {
  const m = DEMO_MATCHES.find((x) => x.id === matchId);
  if (!m) throw new MockError(404, "snapshot_not_found", "Snapshot not found.");
  const own = TEAMS[side === "home" ? m.home : m.away]!;
  const opp = TEAMS[side === "home" ? m.away : m.home]!;
  const formation = CATALOGUE.formations.find((f) => f.id === own.formation)!;
  const assignments: Record<string, string> = {};
  const instructions: Record<string, Record<string, string>> = {};
  formation.slots.forEach((slot, i) => {
    const p = own.players[i]!;
    assignments[slot.id] = p.id;
    instructions[p.id] = Object.fromEntries(CATALOGUE.player_instructions[slot.role].map((d) => [d.key, d.default]));
  });
  const label = (key: TeamTacticKey, v: string) =>
    CATALOGUE.team_tactics.find((t) => t.key === key)!.options.find((o) => o.value === v)!.label;
  const h = TEAMS[m.home]!;
  const a = TEAMS[m.away]!;
  return {
    id,
    match_id: matchId,
    is_synthetic: true,
    source: "demo",
    competition: m.competition,
    created_at: new Date(createdAt).toISOString(),
    expires_at: new Date(createdAt + SNAPSHOT_TTL_MS).toISOString(),
    home: { id: h.id, name: h.name, short_name: h.short_name },
    away: { id: a.id, name: a.name, short_name: a.short_name },
    controlled_side: side,
    checkpoint: { minute: m.minute, remaining_minutes: Math.max(0, 90 - m.minute), score: m.score },
    squad: own.players,
    original_tactics: { formation: own.formation, assignments, team: { ...own.style }, player_instructions: instructions },
    opposition: {
      formation: opp.formation,
      summary: (Object.keys(opp.style) as TeamTacticKey[]).map((k) => ({
        label: CATALOGUE.team_tactics.find((t) => t.key === k)!.label,
        value: label(k, opp.style[k]),
      })),
      assumptions: [
        "Opposition tactical policy is fixed for the remainder of the match.",
        "Opposition performance may respond to your changes; its tactics do not.",
        "No substitutions, injuries or dismissals are modelled.",
      ],
    },
    data_quality: {
      observed: ["Score and minute at checkpoint", "Starting formations"],
      derived: ["Team strength ratings from synthetic checkpoint statistics"],
      assumed: ["Players remain available and fit", "Fatigue is not modelled"],
      unknown: ["Physical tracking data", "Individual player form"],
    },
  };
}

/* ---------------------------------------------------------- Validation */

const roleGroup = (r: RoleCode) => CATALOGUE.role_groups[r];

export function validate(snapshot: Snapshot, draft: TacticsDraft): ValidationResponse {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const formation = CATALOGUE.formations.find((f) => f.id === draft.formation);
  if (!formation) {
    errors.push({ field: "formation", code: "unknown_formation", message: `Formation "${draft.formation}" is not in the catalogue.` });
    return { valid: false, errors, warnings, changes: [] };
  }
  const squadIds = new Set(snapshot.squad.map((p) => p.id));
  const seen = new Set<string>();
  for (const slot of formation.slots) {
    const pid = draft.assignments[slot.id];
    if (!pid) {
      errors.push({ field: `assignments.${slot.id}`, code: "empty_slot", message: `${slot.label} has no player assigned.` });
      continue;
    }
    if (!squadIds.has(pid)) errors.push({ field: `assignments.${slot.id}`, code: "unknown_player", message: `${slot.label} is assigned a player outside the squad.` });
    if (seen.has(pid)) errors.push({ field: `assignments.${slot.id}`, code: "duplicate_player", message: `A player is assigned to more than one slot.` });
    seen.add(pid);
    const player = snapshot.squad.find((p) => p.id === pid);
    if (player) {
      if ((slot.role === "GK") !== (player.position === "GK"))
        errors.push({
          field: `assignments.${slot.id}`,
          code: "goalkeeper_slot",
          message: slot.role === "GK" ? `Only a goalkeeper can play in the GK slot.` : `${player.name} is a goalkeeper and can only play in the GK slot.`,
        });
      else if (roleGroup(slot.role) !== roleGroup(player.position))
        warnings.push({ field: `assignments.${slot.id}`, code: "out_of_position", message: `${player.name} (${player.position}) is playing out of position at ${slot.label}.` });
    }
    const instr = draft.player_instructions[pid] ?? {};
    const defs = CATALOGUE.player_instructions[slot.role];
    for (const [k, v] of Object.entries(instr)) {
      const def = defs.find((d) => d.key === k);
      if (!def) errors.push({ field: `player_instructions.${pid}.${k}`, code: "instruction_incompatible", message: `"${k}" is not available for ${slot.label}.` });
      else if (!def.options.some((o) => o.value === v))
        errors.push({ field: `player_instructions.${pid}.${k}`, code: "invalid_option", message: `Invalid value for ${def.label}.` });
    }
  }
  if (Object.keys(draft.assignments).length !== formation.slots.length || seen.size !== 11)
    errors.push({ field: "assignments", code: "eleven_required", message: "Exactly eleven unique players are required." });
  for (const dim of CATALOGUE.team_tactics) {
    const v = draft.team[dim.key];
    if (!dim.options.some((o) => o.value === v))
      errors.push({ field: `team.${dim.key}`, code: "invalid_option", message: `${dim.label} must be one of the catalogue values.` });
  }
  return { valid: errors.length === 0, errors, warnings, changes: diff(snapshot, draft) };
}

export function diff(snapshot: Snapshot, draft: TacticsDraft): ChangeItem[] {
  const o = snapshot.original_tactics;
  const changes: ChangeItem[] = [];
  if (o.formation !== draft.formation) changes.push({ kind: "formation", label: "Formation", from: o.formation, to: draft.formation });
  for (const dim of CATALOGUE.team_tactics) {
    if (o.team[dim.key] !== draft.team[dim.key]) {
      const l = (v: string) => dim.options.find((x) => x.value === v)?.label ?? v;
      changes.push({ kind: "team_tactic", label: dim.label, from: l(o.team[dim.key]), to: l(draft.team[dim.key]) });
    }
  }
  const of = CATALOGUE.formations.find((f) => f.id === o.formation)!;
  const nf = CATALOGUE.formations.find((f) => f.id === draft.formation);
  const slotOf = (assign: Record<string, string>, pid: string) => Object.entries(assign).find(([, v]) => v === pid)?.[0];
  for (const p of snapshot.squad) {
    const os = of.slots.find((s) => s.id === slotOf(o.assignments, p.id));
    const ns = nf?.slots.find((s) => s.id === slotOf(draft.assignments, p.id));
    if (os && ns && os.label !== ns.label) changes.push({ kind: "assignment", label: p.name, from: os.label, to: ns.label });
    const oi = o.player_instructions[p.id] ?? {};
    const ni = draft.player_instructions[p.id] ?? {};
    const role = ns?.role ?? os?.role;
    if (!role) continue;
    for (const def of CATALOGUE.player_instructions[role]) {
      const before = oi[def.key] ?? def.default;
      const after = ni[def.key] ?? def.default;
      if (before !== after) {
        const l = (v: string) => def.options.find((x) => x.value === v)?.label ?? v;
        changes.push({ kind: "player_instruction", label: `${p.name} · ${def.label}`, from: l(before), to: l(after) });
      }
    }
  }
  return changes;
}

/* ---------------------------------------------------------- Rule table */

type Mods = { att: number; def: number; qual: number };
const N: Mods = { att: 1, def: 1, qual: 1 };

const TEAM_RULES: Record<TeamTacticKey, Record<string, Mods>> = {
  mentality: { defensive: { att: 0.8, def: 0.84, qual: 1 }, balanced: N, attacking: { att: 1.2, def: 1.16, qual: 1 } },
  pressing: { low: { att: 0.95, def: 0.95, qual: 1 }, medium: N, high: { att: 1.1, def: 1.07, qual: 1 } },
  defensive_line: { deep: { att: 0.93, def: 0.91, qual: 1 }, medium: N, high: { att: 1.06, def: 1.1, qual: 1 } },
  width: { narrow: { att: 0.97, def: 0.96, qual: 1.04 }, balanced: N, wide: { att: 1.06, def: 1.03, qual: 0.97 } },
  tempo: { slow: { att: 0.93, def: 0.94, qual: 1.03 }, normal: N, fast: { att: 1.08, def: 1.05, qual: 0.98 } },
  passing: { short: { att: 0.96, def: 0.98, qual: 1.12 }, mixed: N, direct: { att: 1.1, def: 1.02, qual: 0.86 } },
};

const FORMATION_RULES: Record<string, Mods> = {
  "4-3-3": { att: 1.04, def: 1.0, qual: 1 },
  "4-2-3-1": { att: 1.02, def: 0.97, qual: 1 },
  "4-4-2": { att: 1.0, def: 0.99, qual: 1 },
  "4-1-4-1": { att: 0.97, def: 0.95, qual: 1 },
  "3-5-2": { att: 1.01, def: 1.0, qual: 1 },
  "3-4-3": { att: 1.1, def: 1.08, qual: 1 },
  "5-3-2": { att: 0.88, def: 0.87, qual: 1 },
};

const INSTRUCTION_RULES: Record<string, Mods> = {
  "distribution:long": { att: 1.0, def: 1.0, qual: 0.97 },
  "distribution:short": { att: 0.99, def: 1.01, qual: 1.02 },
  "defending:step_up": { att: 1.01, def: 1.03, qual: 1 },
  "support:overlap": { att: 1.03, def: 1.025, qual: 1 },
  "support:stay_back": { att: 0.98, def: 0.98, qual: 1 },
  "forward_runs:often": { att: 1.025, def: 1.02, qual: 1 },
  "forward_runs:rarely": { att: 0.99, def: 0.99, qual: 1 },
  "movement:roam": { att: 1.02, def: 1.0, qual: 1.01 },
  "positioning:cut_inside": { att: 1.0, def: 1.0, qual: 1.04 },
  "movement:in_behind": { att: 1.03, def: 1.0, qual: 0.98 },
  "movement:hold_up": { att: 0.99, def: 0.99, qual: 1.02 },
};

function modsFor(snapshot: Snapshot, t: TacticsDraft) {
  const parts: { source: string; mods: Mods }[] = [];
  parts.push({ source: `Formation: ${t.formation}`, mods: FORMATION_RULES[t.formation] ?? N });
  for (const dim of CATALOGUE.team_tactics) {
    const v = t.team[dim.key];
    const label = dim.options.find((o) => o.value === v)?.label ?? v;
    parts.push({ source: `${dim.label}: ${label}`, mods: TEAM_RULES[dim.key][v] ?? N });
  }
  const formation = CATALOGUE.formations.find((f) => f.id === t.formation)!;
  for (const slot of formation.slots) {
    const pid = t.assignments[slot.id]!;
    const player = snapshot.squad.find((p) => p.id === pid);
    if (!player) continue;
    if (roleGroup(slot.role) !== roleGroup(player.position))
      parts.push({ source: `${player.name} out of position (${slot.label})`, mods: { att: 0.985, def: 1.02, qual: 1 } });
    const instr = t.player_instructions[pid] ?? {};
    for (const [k, v] of Object.entries(instr)) {
      const def = CATALOGUE.player_instructions[slot.role].find((d) => d.key === k);
      if (!def || v === def.default) continue;
      const m = INSTRUCTION_RULES[`${k}:${v}`];
      if (m) parts.push({ source: `${player.name}: ${def.label} → ${def.options.find((o) => o.value === v)?.label}`, mods: m });
    }
  }
  return parts;
}

function combine(parts: { mods: Mods }[], strength = 1): Mods {
  return parts.reduce(
    (acc, { mods }) => ({
      att: acc.att * (1 + (mods.att - 1) * strength),
      def: acc.def * (1 + (mods.def - 1) * strength),
      qual: acc.qual * (1 + (mods.qual - 1) * strength),
    }),
    { ...N },
  );
}

/* ---------------------------------------------------------- Simulation */

interface Rates {
  goalsFor: number;
  goalsAgainst: number;
  quality: number;
}

function rates(snapshot: Snapshot, t: TacticsDraft, strength = 1, oppScale = 1): Rates {
  const m = DEMO_MATCHES.find((x) => x.id === snapshot.match_id)!;
  const own = TEAMS[snapshot.controlled_side === "home" ? m.home : m.away]!;
  const opp = TEAMS[snapshot.controlled_side === "home" ? m.away : m.home]!;
  const c = combine(modsFor(snapshot, t), strength);
  const R = snapshot.checkpoint.remaining_minutes / 90;
  // Chance quality scales goal output too: better chances, fewer of them.
  const qualityShift = 1 + (c.qual - 1) * 0.5;
  return {
    goalsFor: own.attack * opp.defence * c.att * qualityShift * R,
    goalsAgainst: opp.attack * own.defence * c.def * oppScale * R,
    quality: 0.105 * c.qual,
  };
}

function sample(snapshot: Snapshot, r: Rates, runs: number, seed: number): ScenarioResult {
  const rnd = mulberry32(seed);
  let w = 0, d = 0, l = 0;
  const counts = new Map<string, number>();
  const ctrlHome = snapshot.controlled_side === "home";
  const s0 = snapshot.checkpoint.score;
  const [f0, a0] = ctrlHome ? [s0.home, s0.away] : [s0.away, s0.home];
  for (let i = 0; i < runs; i++) {
    const gf = poisson(r.goalsFor, rnd);
    const ga = poisson(r.goalsAgainst, rnd);
    const F = f0 + gf, A = a0 + ga;
    if (F > A) w++;
    else if (F === A) d++;
    else l++;
    const key = ctrlHome ? `${F}-${A}` : `${A}-${F}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k, n]) => {
      const [home, away] = k.split("-").map(Number) as [number, number];
      return { score: { home, away }, probability: n / runs };
    });
  const oppQuality = 0.1;
  const fa = (f: number, a: number): ForAgainst => ({ for: round(f, 2), against: round(a, 2) });
  return {
    probabilities: { win: w / runs, draw: d / runs, loss: l / runs },
    expected_remaining_goals: fa(r.goalsFor, r.goalsAgainst),
    expected_remaining_shots: fa(r.goalsFor / r.quality, r.goalsAgainst / oppQuality),
    chance_quality: fa(r.quality, oppQuality),
    top_scorelines: top,
  };
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function ledger(snapshot: Snapshot, draft: TacticsDraft): RuleEffect[] {
  const before = new Map(modsFor(snapshot, snapshot.original_tactics).map((p) => [p.source.split(":")[0]!, p]));
  const after = modsFor(snapshot, draft);
  const effects: RuleEffect[] = [];
  const fmt = (r: number) => `${r > 1 ? "+" : "−"}${Math.abs((r - 1) * 100).toFixed(1)}%`;
  for (const p of after) {
    const key = p.source.split(":")[0]!;
    const prev = before.get(key);
    if (prev && prev.source === p.source) continue;
    const base = prev?.mods ?? N;
    const att = p.mods.att / base.att;
    const def = p.mods.def / base.def;
    const qual = p.mods.qual / base.qual;
    const id = (s: string) => `${hash(p.source + s).toString(36)}`;
    if (Math.abs(att - 1) > 0.001)
      effects.push({ id: id("a"), source: p.source, category: "attacking", metric: "Own chance creation rate", direction: att > 1 ? "increase" : "decrease", magnitude: fmt(att), description: att > 1 ? "Creates more attacking situations." : "Creates fewer attacking situations." });
    if (Math.abs(qual - 1) > 0.001)
      effects.push({ id: id("q"), source: p.source, category: "attacking", metric: "Average chance quality", direction: qual > 1 ? "increase" : "decrease", magnitude: fmt(qual), description: qual > 1 ? "Attempts come from better positions." : "More attempts, from worse positions." });
    if (Math.abs(def - 1) > 0.001)
      effects.push({ id: id("d"), source: p.source, category: "defensive", metric: "Opposition chance creation", direction: def > 1 ? "increase" : "decrease", magnitude: fmt(def), description: def > 1 ? "Concedes more space to the opposition." : "Limits opposition opportunities." });
    if (att > 1.001 && def > 1.001)
      effects.push({ id: id("t"), source: p.source, category: "trade_off", metric: "Risk balance", direction: "increase", magnitude: `${fmt(att)} / ${fmt(def)}`, description: "More attacking output, paid for with defensive exposure." });
    else if (att < 0.999 && def < 0.999)
      effects.push({ id: id("t"), source: p.source, category: "trade_off", metric: "Risk balance", direction: "decrease", magnitude: `${fmt(att)} / ${fmt(def)}`, description: "Safer defensively, at the cost of attacking output." });
  }
  // Removed items (e.g. an out-of-position flag that no longer applies).
  for (const [key, prev] of before) {
    if (!after.some((p) => p.source.split(":")[0] === key) && (prev.mods.att !== 1 || prev.mods.def !== 1))
      effects.push({ id: hash(prev.source + "r").toString(36), source: `${prev.source} (removed)`, category: "trade_off", metric: "Rule no longer applies", direction: "decrease", magnitude: "—", description: "This effect from the original setup is no longer active." });
  }
  return effects;
}

function timeline(snapshot: Snapshot, r: Rates, seed: number): SimulationResult["timeline"] {
  const rnd = mulberry32(seed ^ 0x9e3779b9);
  const start = snapshot.checkpoint.minute;
  const remaining = snapshot.checkpoint.remaining_minutes;
  const ctrlHome = snapshot.controlled_side === "home";
  const raw: { minute: number; team: "controlled" | "opposition"; goal: boolean }[] = [];
  const add = (team: "controlled" | "opposition", shots: number, q: number) => {
    const n = poisson(shots, rnd);
    for (let i = 0; i < n; i++) raw.push({ minute: start + 1 + Math.floor(rnd() * Math.max(1, remaining)), team, goal: rnd() < q });
  };
  add("controlled", r.goalsFor / r.quality, r.quality);
  add("opposition", r.goalsAgainst / 0.1, 0.1);
  raw.sort((a, b) => a.minute - b.minute);
  const score = { ...snapshot.checkpoint.score };
  const events: TimelineEvent[] = raw.map((e) => {
    if (e.goal) {
      const homeScored = (e.team === "controlled") === ctrlHome;
      if (homeScored) score.home++;
      else score.away++;
    }
    return { minute: Math.min(90, e.minute), team: e.team, type: e.goal ? "goal" : "shot", running_score: { ...score } };
  });
  return { initial_score: snapshot.checkpoint.score, final_score: { ...score }, events };
}

export function simulate(snapshot: Snapshot, draft: TacticsDraft, idempotencyKey: string): SimulationResult {
  const v = validate(snapshot, draft);
  if (!v.valid) throw new MockError(422, "invalid_tactics", "The tactics draft failed validation.", v.errors);
  if (snapshot.checkpoint.remaining_minutes <= 0) throw new MockError(409, "no_time_remaining", "No regulation time remains at this checkpoint.");
  const seed = hash(snapshot.id);
  const baseR = rates(snapshot, snapshot.original_tactics);
  const altR = rates(snapshot, draft);
  const baseline = sample(snapshot, baseR, RUNS, seed);
  const alternative = sample(snapshot, altR, RUNS, seed);
  const deltaWin = (alternative.probabilities.win - baseline.probabilities.win) * 100;

  const tested: number[] = [];
  for (const strength of [0.5, 1, 1.5])
    for (const opp of [0.9, 1.1]) {
      const b = sample(snapshot, rates(snapshot, snapshot.original_tactics, strength, opp), 1000, seed + 1);
      const a = sample(snapshot, rates(snapshot, draft, strength, opp), 1000, seed + 1);
      tested.push((a.probabilities.win - b.probabilities.win) * 100);
    }
  const lo = Math.min(...tested, deltaWin);
  const hi = Math.max(...tested, deltaWin);
  const classification: SensitivityClass =
    Math.abs(deltaWin) < 1 && Math.abs(hi - lo) < 3 ? "negligible" : lo > 0 ? "stable_positive" : hi < 0 ? "stable_negative" : "crosses_zero";

  const created = Date.now();
  return {
    id: `res_${hash(idempotencyKey + snapshot.id).toString(36)}${created.toString(36)}`,
    snapshot_id: snapshot.id,
    created_at: new Date(created).toISOString(),
    expires_at: snapshot.expires_at,
    model_version: MODEL_VERSION,
    calibration: "uncalibrated",
    run_count: RUNS,
    controlled_side: snapshot.controlled_side,
    baseline,
    alternative,
    delta_pp: {
      win: round(deltaWin, 1),
      draw: round((alternative.probabilities.draw - baseline.probabilities.draw) * 100, 1),
      loss: round((alternative.probabilities.loss - baseline.probabilities.loss) * 100, 1),
    },
    changes: v.changes,
    rule_ledger: ledger(snapshot, draft),
    sensitivity: {
      nominal_win_delta_pp: round(deltaWin, 1),
      tested_range_pp: [round(lo, 1), round(hi, 1)],
      classification,
      assumptions_tested: ["Tactical effect strength ×0.5 to ×1.5", "Opposition attacking output ±10%"],
    },
    timeline: timeline(snapshot, altR, seed + hash(idempotencyKey)),
  };
}

/* ------------------------------------------------------- AI fallbacks */

export function diagnosis(snapshot: Snapshot): AIAnalysis {
  const ctrl = snapshot.controlled_side === "home" ? snapshot.home : snapshot.away;
  const s = snapshot.checkpoint.score;
  const [f, a] = snapshot.controlled_side === "home" ? [s.home, s.away] : [s.away, s.home];
  const state = f > a ? `leading by ${f - a}` : f < a ? `trailing by ${a - f}` : "level";
  const rem = snapshot.checkpoint.remaining_minutes;
  const opp = snapshot.opposition;
  const oppPress = opp.summary.find((x) => x.label.startsWith("Pressing"))?.value ?? "unknown";
  const oppLine = opp.summary.find((x) => x.label.startsWith("Defensive line"))?.value ?? "unknown";
  return {
    id: `diag_${hash(snapshot.id).toString(36)}`,
    kind: "diagnosis",
    source: "deterministic_fallback",
    model: null,
    generated_at: new Date().toISOString(),
    observations: [
      `${ctrl.name} are ${state} at ${snapshot.checkpoint.minute}′ with about ${rem} minutes of regulation time left.`,
      `The opposition set up in a ${opp.formation} with ${oppPress.toLowerCase()} pressing and a ${oppLine.toLowerCase()} defensive line.`,
    ],
    considerations:
      f < a
        ? ["Chasing the game usually means accepting more exposure in exchange for more chances.", "Compare a direct approach against a patient one — they trade chance volume against chance quality."]
        : f > a
          ? ["Protecting a lead often means reducing opposition chances rather than adding your own.", "A deeper line limits space behind but invites pressure."]
          : ["With the score level, small changes in risk balance can tilt the outcome either way.", "Check whether added attacking output outweighs extra defensive exposure."],
    risks: ["Higher attacking intent typically increases opposition chance creation.", "The model is uncalibrated; treat differences as directional, not precise."],
    evidence: [
      { label: "Checkpoint", value: `${snapshot.checkpoint.minute}′, ${s.home}–${s.away}` },
      { label: "Opposition formation", value: opp.formation },
    ],
    missing_evidence: snapshot.data_quality.unknown,
    assumptions: opp.assumptions,
  };
}

export function explanation(result: SimulationResult): AIAnalysis {
  const d = result.delta_pp.win;
  const att = result.rule_ledger.filter((r) => r.category === "attacking");
  const def = result.rule_ledger.filter((r) => r.category === "defensive");
  const sens = result.sensitivity;
  const dir = d > 0 ? "raised" : d < 0 ? "lowered" : "did not change";
  return {
    id: `expl_${result.id}`,
    kind: "explanation",
    source: "deterministic_fallback",
    model: null,
    generated_at: new Date().toISOString(),
    observations: [
      `Your changes ${dir} the modelled win probability${d !== 0 ? ` by ${Math.abs(d).toFixed(1)} percentage points` : ""} across ${result.run_count.toLocaleString()} runs.`,
      `Expected remaining goals moved from ${result.baseline.expected_remaining_goals.for} to ${result.alternative.expected_remaining_goals.for} for your team, and from ${result.baseline.expected_remaining_goals.against} to ${result.alternative.expected_remaining_goals.against} against.`,
    ],
    considerations: [
      att.length ? `Attacking effects came from: ${[...new Set(att.map((r) => r.source))].slice(0, 3).join("; ")}.` : "No attacking effects were triggered by your changes.",
      def.length ? `Defensive effects came from: ${[...new Set(def.map((r) => r.source))].slice(0, 3).join("; ")}.` : "No defensive effects were triggered by your changes.",
    ],
    risks: [
      sens.classification === "crosses_zero"
        ? "Across the tested assumptions the effect changes sign — the direction of the change is not robust."
        : sens.classification === "negligible"
          ? "The change is small relative to the tested range; it may not be meaningful."
          : `The direction held across the tested assumptions (${sens.tested_range_pp[0]} to ${sens.tested_range_pp[1]} pp).`,
      "The model is uncalibrated: ranges are not confidence intervals.",
    ],
    evidence: [
      { label: "Run count", value: result.run_count.toLocaleString() },
      { label: "Model", value: result.model_version },
      { label: "Rule ledger entries", value: String(result.rule_ledger.length) },
    ],
    missing_evidence: ["Player-level form and fatigue", "Opposition in-game adaptation"],
    assumptions: sens.assumptions_tested,
  };
}
