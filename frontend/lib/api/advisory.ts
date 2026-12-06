import type { Snapshot, SimulationResult } from "@/types/api";
import type { Advisory, AdvisoryStatus, AdvisoryTarget } from "@/types/advisory";
import { API_BASE_URL, ApiError, request } from "./client";
import { array, boolean, date, freezeState, malformed, nullable, number, object, string, strings } from "./contracts";

const sections = {
  diagnosis: ["situation", "observations", "problems", "considerations", "risks", "missing", "assumptions"],
  explanation: ["overall", "changes", "attacking", "defensive", "trade_offs", "sensitivity", "experiments", "limitations"],
};
function choice(v: unknown, options: readonly string[]) { const s = string(v); if (!options.includes(s)) malformed(); return s; }
function target(value: Omit<AdvisoryTarget, "key">, context: string): AdvisoryTarget {
  return { ...value, key: JSON.stringify([API_BASE_URL, context, value]) };
}
export function diagnosisTarget(snapshot: Snapshot): AdvisoryTarget {
  if (!snapshot.core) throw new ApiError(409, "missing_snapshot", "A backend checkpoint is required.");
  const c = snapshot.core;
  return target({ analysis_type: "diagnosis", snapshot_id: c.state.source_type === "synthetic" ? `demo:${c.source_id}` : c.snapshot_id, controlled_team_id: c.controlled_team_id, simulation_id: null }, snapshot.id);
}
export function explanationTarget(result: SimulationResult): AdvisoryTarget {
  if (!result.core?.simulation_id) throw new ApiError(409, "missing_reference", "The completed simulation reference is unavailable. Do not rerun solely to reconstruct advice.");
  return target({ analysis_type: "explanation", snapshot_id: result.core.wire.snapshot_id, controlled_team_id: result.core.wire.context.controlled_team_id, simulation_id: result.core.simulation_id }, result.id);
}
/** Structural and identity checks only. The server owns the evidence catalogue and semantic validation. */
export function decodeAdvisory(v: unknown, expected: AdvisoryTarget): Advisory {
  const a = object(v); if (string(a.headline).length > 120) malformed();
  const m = object(a.metadata);
  for (const k of ["analysis_type", "snapshot_id", "controlled_team_id", "simulation_id"] as const) if (m[k] !== expected[k]) malformed();
  const source = choice(m.response_source, ["groq", "deterministic"]);
  const fallback = boolean(m.fallback_used); const reason = nullable(m.fallback_reason, string); const model = nullable(m.model_identifier, string);
  if (source === "groq" ? fallback || reason !== null || !model : !fallback || !reason || model !== null) malformed();
  string(m.prompt_version); if (!/^[a-f0-9]{64}$/.test(string(m.evidence_hash))) malformed();
  date(m.generated_at_utc); boolean(m.cached); strings(m.limitations);
  Object.values(object(m.timings_ms)).forEach((v) => number(v));
  const ss = array(a.sections); const names = ss.map((v) => string(object(v).section));
  if (names.length !== sections[expected.analysis_type].length || new Set(names).size !== names.length || names.some((s) => !sections[expected.analysis_type].includes(s))) malformed();
  for (const s of ss) {
    const items = array(object(s).items); if (items.length < 1 || items.length > 5) malformed();
    const ids = new Set<string>();
    for (const value of items) {
      const e = object(value); const id = string(e.evidence_id); if (!/^E\d{3}$/.test(id) || ids.has(id)) malformed(); ids.add(id);
      choice(e.category, ["synthetic", "observed", "derived", "assumed", "simulated", "unknown"]); choice(e.team, ["controlled", "opposition", "both", "none"]);
      if (string(e.text).length > 1000) malformed(); const fields = strings(e.source_fields); if (!fields.length || fields.length > 8) malformed();
      const ps = array(e.provenance); if (ps.length > 64) malformed();
      for (const p of ps) { const f = object(p); string(f.field); choice(f.category, ["synthetic", "observed", "assumed", "derived", "unknown"]); string(f.source_ref); strings(f.evidence_ids); nullable(f.method, string); }
    }
  }
  return freezeState(v as Advisory);
}
const active = new Set<string>();
export const advisoryApi = {
  status: (signal?: AbortSignal) => request("/ai/status", { signal, decode: (v) => {
    const s = object(v); choice(s.availability, ["disabled", "missing_credentials", "free_tier_unconfirmed", "configured"]);
    boolean(s.credentials_configured); boolean(s.fallback_available); strings(s.restrictions);
    const capabilities = strings(s.supported_capabilities); if (capabilities.length !== 2 || !capabilities.includes("diagnosis") || !capabilities.includes("explanation")) malformed();
    return freezeState(v as AdvisoryStatus);
  } }),
  async analyze(t: AdvisoryTarget, signal?: AbortSignal): Promise<Advisory> {
    // Several local result cards can refer to the same server evidence.
    const requestKey = JSON.stringify([API_BASE_URL, t.analysis_type, t.snapshot_id, t.controlled_team_id, t.simulation_id]);
    if (active.has(requestKey)) throw new ApiError(409, "analysis_busy", "This analysis is already being requested.");
    active.add(requestKey);
    try {
      return await request(t.analysis_type === "diagnosis" ? "/ai/diagnose" : "/ai/explain", {
        method: "POST", body: t.analysis_type === "diagnosis" ? { snapshot_id: t.snapshot_id, controlled_team_id: t.controlled_team_id } : { simulation_id: t.simulation_id },
        signal, timeoutMs: 35000, decode: (v) => decodeAdvisory(v, t),
      });
    } finally { active.delete(requestKey); }
  },
};
