import type { SimulationResult, Snapshot, TacticsDraft, ScenarioResult } from "@/types/api";
import type { TacticalConfig } from "@/types/backend";
import type { BranchResult, SimulationWire } from "@/types/simulation";
import { API_BASE_URL, ApiError, request } from "./client";
import { array, boolean, decodePlan, freezeState, malformed, nullable, number, object, string, strings } from "./contracts";
import { planChanges, toDraft, toPlan, validationBody } from "./core";

export const DEFAULT_SIMULATION = { seed: 20261205, runs: 2000 } as const;
const outcomes = ["win", "draw", "loss"] as const;
function finite(v: unknown) { return number(v, -Infinity); }
function integer(v: unknown, min: number, max: number) { const n = number(v, min, max); if (!Number.isSafeInteger(n)) malformed(); return n; }
function triple(v: unknown, probability = false) {
  const o = object(v); outcomes.forEach((k) => probability ? number(o[k], 0, 1) : finite(o[k]));
  if (probability && Math.abs(outcomes.reduce((sum, k) => sum + Number(o[k]), 0) - 1) > 1e-8) malformed();
}
function sampling(v: unknown) { const o = object(v); outcomes.forEach((k) => nullable(o[k], (v) => number(v))); }
function score(v: unknown): [number, number] { const s = array(v); if (s.length !== 2) malformed(); return [integer(s[0], 0, 10000), integer(s[1], 0, 10000)]; }
function hash(v: unknown) { if (!/^[a-f0-9]{64}$/.test(string(v))) malformed(); }
function numericRecord(v: unknown) { Object.values(object(v)).forEach(finite); }
function distribution(v: unknown) {
  const d = object(v); if (!Object.keys(d).length) malformed();
  for (const [key, value] of Object.entries(d)) { if (!/^\d+-\d+$/.test(key)) malformed(); number(value, 0, 1); }
  if (Math.abs(Object.values(d).reduce<number>((sum, v) => sum + Number(v), 0) - 1) > 1e-8) malformed();
}
export function samePlan(a: TacticalConfig, b: TacticalConfig) {
  const normalized = (p: TacticalConfig) => ({ formation: p.formation,
    assignments: [...p.assignments].sort((a, b) => a.slot - b.slot),
    tactics: Object.fromEntries(Object.entries(p.tactics).sort(([a], [b]) => a.localeCompare(b))),
    instructions: [...p.instructions].sort((a, b) => a.player_id.localeCompare(b.player_id)) });
  return JSON.stringify(normalized(a)) === JSON.stringify(normalized(b));
}
/** Exact serialized plan identity is used for stale labeling, not model scoring. */
export function simulationPlanIdentity(snapshot: Snapshot, draft: TacticsDraft, config: { seed: number; runs: number } = DEFAULT_SIMULATION) {
  return JSON.stringify([snapshot.id, snapshot.core?.state, config.seed, config.runs, toPlan(draft)]);
}
function branch(v: unknown, ids: string[], initial: [number, number], minute: number, horizon: number) {
  const b = object(v); triple(b.probabilities, true); sampling(b.probability_mc_se); distribution(b.final_score_distribution);
  const parameters = array(b.parameters); if (parameters.length !== 2) malformed();
  const teams = parameters.map((v) => {
    const p = object(v); const id = string(p.team_id); if (!ids.includes(id)) malformed();
    number(p.shots_per_minute, 0, .5); number(p.quality, .005, .5); if (p.horizon !== horizon) malformed(); strings(p.provenance);
    for (const key of ["expected_remaining_shots", "expected_remaining_goals", "sample_mean_remaining_shots", "sample_mean_remaining_goals", "expected_final_goals"]) number(p[key]);
    return id;
  });
  if (new Set(teams).size !== 2 || b.representative_run_index !== 0) malformed();
  const running = [...initial]; let previous = minute;
  for (const value of array(b.representative_timeline)) {
    const e = object(value); const time = number(e.minute, minute, 90); if (time < previous) malformed(); previous = time;
    const team = ids.indexOf(string(e.team_id)); if (team < 0 || e.event_type !== "shot") malformed();
    boolean(e.goal); number(e.quality, 0, 1); if (e.goal) running[team] += 1;
    if (JSON.stringify(score(e.running_score)) !== JSON.stringify(running)) malformed();
  }
  if (JSON.stringify(score(b.representative_final_score)) !== JSON.stringify(running)) malformed();
}
function sensitivity(v: unknown) {
  const s = object(v);
  outcomes.forEach((k) => {
    const o = object(s[k]); const range = array(o.range_pp); if (range.length !== 2 || finite(range[0]) > finite(range[1])) malformed();
    boolean(o.crosses_zero); boolean(o.direction_stable); string(o.classification);
  });
}

/** Decode both branches atomically: an incomplete comparison is never rendered.
 * Consistency checks validate server outputs; they do not generate outcomes. */
export function decodeSimulation(v: unknown): SimulationWire {
  const r = object(v);
  if (!r.baseline || !r.alternative) throw new ApiError(502, "comparison_unavailable", "The baseline or alternative result is unavailable, so no comparison can be displayed. Your draft is preserved.");
  if (r.schema_version !== "simulation-result-v1" || r.model_version !== "xicraft-experimental-v1") malformed();
  string(r.snapshot_id); hash(r.snapshot_hash); boolean(r.synthetic);
  if (!["synthetic", "live", "historical"].includes(string(r.source_type))) malformed();
  if (r.synthetic !== (r.source_type === "synthetic") || r.snapshot_authority !== (r.synthetic ? "client-submitted synthetic; not provider-verified" : "server-owned provider checkpoint")) malformed();
  integer(r.seed, 0, Number.MAX_SAFE_INTEGER); integer(r.runs, 1, 10000);
  const ids = strings(r.team_order); if (ids.length !== 2 || new Set(ids).size !== 2) malformed();
  const c = object(r.context); const team = string(c.controlled_team_id); const opponent = string(c.opposition_team_id);
  if (!ids.includes(team) || !ids.includes(opponent) || team === opponent) malformed();
  const initial = score(c.initial_score); const minute = number(c.intervention_minute, 0, 90); const horizon = number(c.horizon_minutes, 0, 90);
  if (minute + horizon !== 90) malformed();
  decodePlan(r.baseline_plan); decodePlan(r.alternative_plan);
  const policy = object(r.opposition_policy); if (policy.team_id !== opponent) malformed(); decodePlan(policy.fixed_plan); object(policy.attributes); array(policy.provenance);
  branch(r.baseline, ids, initial, minute, horizon); branch(r.alternative, ids, initial, minute, horizon);
  triple(r.probability_delta_pp); sampling(r.paired_delta_mc_se_pp);
  const b = object(object(r.baseline).probabilities); const a = object(object(r.alternative).probabilities); const delta = object(r.probability_delta_pp);
  for (const k of outcomes) if (Math.abs((Number(a[k]) - Number(b[k])) * 100 - Number(delta[k])) > 1e-7) malformed();
  for (const value of array(r.rule_ledger)) {
    const e = object(value); if (!ids.includes(string(e.team_id)) || !["C01", "C02", "C03", "C04", "C05", "BOUND", "PARAMETER_BOUND"].includes(string(e.rule_id)) || !["log_rate", "logit_quality", "shots_per_minute", "quality_probability"].includes(string(e.variable))) malformed();
    finite(e.baseline_term); finite(e.alternative_term); finite(e.contribution); string(e.triggering_conditions); string(e.explanation); string(e.status);
  }
  for (const key of ["analytical_baseline", "analytical_alternative"]) { const a = object(r[key]); triple(a, true); number(a.truncated_tail_bound, 0, 1); distribution(a.final_score_distribution); }
  const s = object(r.sensitivity); string(s.model_version); if (s.tested_configurations !== 27) malformed();
  for (const key of ["implementation_hash", "snapshot_hash", "plan_hash", "config_hash", "coefficient_hash"]) hash(s[key]);
  for (const key of ["allocation_version", "method_version", "method"]) string(s[key]);
  triple(s.nominal_delta_pp); sensitivity(s.outcomes); strings(s.evidence_warnings); strings(s.assumptions);
  const cases = array(s.cases); if (cases.length !== 27) malformed();
  cases.forEach((v) => { const c = object(v); string(c.case); numericRecord(c.coefficients); triple(c.delta_pp); });
  const e = object(r.explanation);
  if (e.schema_version !== "explanation-v1" || e.model_version !== r.model_version || e.snapshot_hash !== r.snapshot_hash || JSON.stringify(e.context) !== JSON.stringify(r.context)) malformed();
  array(e.tactical_attributes); array(e.tactical_changes); array(e.computed_effects); object(e.baseline); object(e.alternative);
  triple(e.sampled_delta_pp); triple(e.analytical_delta_pp); sensitivity(e.sensitivity); strings(e.missing_evidence); strings(e.assumptions); strings(e.limitations); string(e.authority);
  const metadata = object(r.metadata); for (const key of ["numerical_snapshot_hash", "config_hash", "coefficient_hash", "implementation_hash", "adapter_hash"]) hash(metadata[key]);
  if (s.model_version !== metadata.kernel_version) malformed();
  for (const key of ["kernel_version", "rng", "python_version"]) string(metadata[key]);
  if (metadata.regulation_policy !== "90 minutes; stoppage time omitted") malformed(); object(metadata.config); numericRecord(metadata.coefficients);
  string(r.data_quality); array(r.provenance); strings(r.missing_data); strings(r.assumptions); strings(r.limitations);
  return freezeState(v as SimulationWire);
}

export function bindSimulation(wire: SimulationWire, snapshot: Snapshot, draft: TacticsDraft, config: { seed: number; runs: number }) {
  const session = snapshot.core; if (!session) malformed();
  const state = session.state; const own = state.teams.find((t) => t.team_id === session.controlled_team_id)!;
  const rival = state.teams.find((t) => t.team_id !== session.controlled_team_id)!;
  if (wire.snapshot_id !== session.snapshot_id || wire.context.controlled_team_id !== session.controlled_team_id || wire.context.opposition_team_id !== rival.team_id || wire.source_type !== state.source_type || wire.seed !== config.seed || wire.runs !== config.runs || JSON.stringify(wire.team_order) !== JSON.stringify(state.teams.map((t) => t.team_id)) || JSON.stringify(wire.context.initial_score) !== JSON.stringify(state.score) || wire.context.intervention_minute !== state.minute || wire.context.horizon_minutes !== state.remaining_minutes) malformed();
  // Registry content_hash uses ensure_ascii=False; simulation snapshot_hash
  // escapes Unicode. Preserve both; they are not interchangeable digests.
  if (!samePlan(wire.baseline_plan, own.original_plan) || !samePlan(wire.alternative_plan, toPlan(draft)) || !samePlan(wire.opposition_policy.fixed_plan, rival.original_plan) || JSON.stringify(wire.opposition_policy.attributes) !== JSON.stringify(rival.profile)) malformed();
}
function projectBranch(b: BranchResult, controlled: string, opposition: string): ScenarioResult {
  const own = b.parameters.find((p) => p.team_id === controlled)!; const rival = b.parameters.find((p) => p.team_id === opposition)!;
  return { probabilities: b.probabilities, expected_remaining_goals: { for: own.expected_remaining_goals, against: rival.expected_remaining_goals }, expected_remaining_shots: { for: own.expected_remaining_shots, against: rival.expected_remaining_shots }, chance_quality: { for: own.quality, against: rival.quality },
    top_scorelines: Object.entries(b.final_score_distribution).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([key, probability]) => { const [home, away] = key.split("-").map(Number); return { score: { home, away }, probability }; }) };
}
export function projectSimulation(wire: SimulationWire, snapshot: Snapshot, draft: TacticsDraft, simulationId: string | null, id = `result-${crypto.randomUUID()}`, received = new Date().toISOString()): SimulationResult {
  bindSimulation(wire, snapshot, draft, wire);
  const initial = wire.context.initial_score; const final = wire.alternative.representative_final_score;
  return { id, snapshot_id: snapshot.id, created_at: received, expires_at: null, model_version: wire.model_version, calibration: "uncalibrated", run_count: wire.runs, controlled_side: snapshot.controlled_side,
    baseline: projectBranch(wire.baseline, wire.context.controlled_team_id, wire.context.opposition_team_id), alternative: projectBranch(wire.alternative, wire.context.controlled_team_id, wire.context.opposition_team_id), delta_pp: wire.probability_delta_pp,
    changes: planChanges(toDraft(wire.baseline_plan), toDraft(wire.alternative_plan)), rule_ledger: [],
    sensitivity: { nominal_win_delta_pp: wire.sensitivity.nominal_delta_pp.win, tested_range_pp: wire.sensitivity.outcomes.win.range_pp, classification: "backend", assumptions_tested: wire.sensitivity.assumptions },
    timeline: { initial_score: { home: initial[0], away: initial[1] }, final_score: { home: final[0], away: final[1] }, events: wire.alternative.representative_timeline.map((e) => ({ minute: e.minute, team: e.team_id === wire.context.controlled_team_id ? "controlled" : "opposition", type: e.goal ? "goal" : "shot", running_score: { home: e.running_score[0], away: e.running_score[1] } })) },
    core: { wire, simulation_id: simulationId, session: snapshot, submitted_draft: structuredClone(draft), plan_identity: simulationPlanIdentity(snapshot, draft, wire), api_base: API_BASE_URL } };
}
const active = new Set<string>();
export async function runCoreSimulation(snapshot: Snapshot, draft: TacticsDraft, signal?: AbortSignal, config: { seed: number; runs: number } = DEFAULT_SIMULATION): Promise<SimulationResult> {
  if (!snapshot.core) throw new ApiError(400, "invalid_session", "Choose a team and checkpoint again.");
  if (!Number.isSafeInteger(config.seed) || config.seed < 0 || !Number.isSafeInteger(config.runs) || config.runs < 1 || config.runs > 10000) throw new ApiError(422, "invalid_parameters", "Use a nonnegative safe-integer seed and 1–10000 runs.");
  if (active.has(snapshot.id)) throw new ApiError(409, "simulation_in_progress", "A simulation for this session is already running.");
  const submitted = structuredClone(draft); const body = { ...validationBody(snapshot.core, submitted), seed: config.seed, runs: config.runs };
  active.add(snapshot.id);
  try {
    return await request("/simulations", { method: "POST", body, signal, decode: (value, response) => {
      const wire = decodeSimulation(value); bindSimulation(wire, snapshot, submitted, config);
      const header = response.headers.get("X-XICraft-Simulation-Id");
      if (header !== null && !/^simulation-[a-f0-9]{64}$/.test(header)) malformed();
      return projectSimulation(wire, snapshot, submitted, header);
    } });
  } finally { active.delete(snapshot.id); }
}
