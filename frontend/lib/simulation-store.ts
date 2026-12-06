"use client";

import type { SimulationResult, Snapshot, TacticsDraft } from "@/types/api";
import { API_BASE_URL, ApiError } from "./api/client";
import { date, decodeState, malformed, nullable, object, string } from "./api/contracts";
import { parseSessionKey, toPlan, toSnapshot } from "./api/core";
import { decodeSimulation, projectSimulation, simulationPlanIdentity } from "./api/simulation";

const LIMIT = 8;
const storageKey = `xicraft:completed-simulations:v1:${API_BASE_URL}`;
const memory = new Map<string, SimulationResult>();
let memoryOnly = false;
type Stored = { version: 1; results: SimulationResult[] };

function restore(value: unknown): SimulationResult {
  const r = object(value); const id = string(r.id); if (!/^result-[a-zA-Z0-9-]+$/.test(id)) malformed();
  const core = object(r.core); if (core.api_base !== API_BASE_URL) malformed();
  const rawSession = object(core.session); const [source, resource, snapshotId, team] = parseSessionKey(string(rawSession.id));
  const sourceCore = object(rawSession.core); const state = decodeState(sourceCore.state);
  if (state.snapshot_id !== snapshotId || sourceCore.controlled_team_id !== team || sourceCore.source_id !== resource || sourceCore.snapshot_id !== snapshotId || source !== (state.source_type === "synthetic" ? "demo" : state.source_type)) malformed();
  const snapshot = toSnapshot(source, resource, state, team, nullable(rawSession.created_at, date), nullable(rawSession.expires_at, date), nullable(sourceCore.content_hash, string));
  const draft = core.submitted_draft as TacticsDraft; toPlan(draft);
  const wire = decodeSimulation(core.wire); const simulationId = nullable(core.simulation_id, string);
  if (simulationId !== null && !/^simulation-[a-f0-9]{64}$/.test(simulationId)) malformed();
  return projectSimulation(wire, snapshot, draft, simulationId, id, date(r.created_at));
}
function entries(): SimulationResult[] {
  if (typeof window === "undefined") return [];
  if (memoryOnly) return [...memory.values()];
  try {
    const text = window.sessionStorage.getItem(storageKey);
    if (!text) return [...memory.values()];
    const stored = JSON.parse(text) as Stored;
    if (stored.version !== 1 || !Array.isArray(stored.results) || stored.results.length > LIMIT) return [];
    return stored.results.flatMap((value) => { try { return [restore(value)]; } catch { return []; } });
  } catch { return [...memory.values()]; }
}
function save(results: SimulationResult[]) {
  memory.clear(); results.forEach((r) => memory.set(r.id, r));
  try { window.sessionStorage.setItem(storageKey, JSON.stringify({ version: 1, results })); memoryOnly = false; } catch { memoryOnly = true; /* Page-lifetime fallback; refresh may lose results. */ }
}
export const simulationStore = {
  clear() { memory.clear(); memoryOnly = false; try { window.sessionStorage.removeItem(storageKey); } catch { /* unavailable */ } },
  set(result: SimulationResult) {
    if (!result.core) throw new ApiError(400, "invalid_result", "Only completed backend simulations belong in this session store.");
    save([...entries().filter((r) => r.id !== result.id), restore(result)].slice(-LIMIT));
  },
  get(id: string): SimulationResult {
    const result = entries().find((r) => r.id === id);
    if (!result) throw new ApiError(404, "result_not_found", "This comparison is no longer in this browser session. Return to the sandbox and run it explicitly.");
    return result;
  },
  list(sessionId: string): SimulationResult[] { return entries().filter((r) => r.snapshot_id === sessionId); },
};

export function resultIsStale(result: SimulationResult, snapshot: Snapshot, draft: TacticsDraft): boolean {
  return !result.core || result.snapshot_id !== snapshot.id || result.core.plan_identity !== simulationPlanIdentity(snapshot, draft, result.core.wire);
}
