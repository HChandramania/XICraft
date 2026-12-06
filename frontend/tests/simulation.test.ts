import { afterEach, describe, expect, it, vi } from "vitest";
import coreFixtures from "./fixtures/core-contracts.json";
import fixture from "./fixtures/simulation-contracts.json";
import { API_BASE_URL, ApiError } from "@/lib/api/client";
import { decodeDemo } from "@/lib/api/contracts";
import { toDraft, toSnapshot, validationBody } from "@/lib/api/core";
import { bindSimulation, decodeSimulation, DEFAULT_SIMULATION, projectSimulation, runCoreSimulation, simulationPlanIdentity } from "@/lib/api/simulation";
import { simulationStore, resultIsStale } from "@/lib/simulation-store";
import { draftStore } from "@/lib/session-store";
import { pct, pp } from "@/lib/utils";

type CaseName = keyof typeof fixture.cases;
function context(key: CaseName = "home_modified") {
  const c = fixture.cases[key]; const demo = decodeDemo(coreFixtures.demos[c.scenario_id as "S02" | "S04"]);
  const snapshot = toSnapshot("demo", c.scenario_id, demo.snapshot, c.controlled_team_id, null, null, null);
  return { snapshot, draft: toDraft(decodeSimulation(c.result).alternative_plan), wire: decodeSimulation(c.result), c };
}
function response(key: CaseName = "home_modified", header = true) { const c = fixture.cases[key]; return new Response(JSON.stringify(c.result), { status: 200, headers: header ? { "X-XICraft-Simulation-Id": c.simulation_id } : {} }); }
function storage() { const map = new Map<string, string>(); vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => map.set(k, v), removeItem: (k: string) => map.delete(k) } }); simulationStore.clear(); return map; }
afterEach(() => { simulationStore.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("actual simulation wire decoding and binding", () => {
  it("accepts actual Python API fixtures, baseline/alternative plans and retained references", () => {
    for (const key of Object.keys(fixture.cases) as CaseName[]) {
      const { snapshot, draft, wire, c } = context(key); bindSimulation(wire, snapshot, draft, DEFAULT_SIMULATION);
      const p = projectSimulation(wire, snapshot, draft, c.simulation_id);
      expect(p.core!.wire).toBe(wire); expect(p.core!.simulation_id).toBe(c.simulation_id); expect(p.core!.api_base).toBe(API_BASE_URL);
      expect(p.snapshot_id).toBe(snapshot.id); expect(wire.context.controlled_team_id).toBe(snapshot.core!.controlled_team_id);
    }
  });
  it("preserves exact no-change baseline equality and engine-authored zero deltas", () => {
    const { snapshot, draft, wire } = context("home_original");
    const p = projectSimulation(wire, snapshot, draft, null);
    expect(wire.baseline).toEqual(wire.alternative); expect(p.baseline).toEqual(p.alternative); expect(p.delta_pp).toEqual({ win: 0, draw: 0, loss: 0 });
  });
  it("maps away-team metrics by ID while score tuples remain in team_order", () => {
    const { snapshot, draft, wire } = context("away_modified");
    const p = projectSimulation(wire, snapshot, draft, null);
    expect(p.controlled_side).toBe("away"); expect(p.alternative.expected_remaining_goals.for).toBe(wire.alternative.parameters.find((p) => p.team_id === "Birch")!.expected_remaining_goals);
    expect(p.timeline.initial_score).toEqual({ home: wire.context.initial_score[0], away: wire.context.initial_score[1] });
    const reversed = structuredClone(wire); reversed.alternative.parameters.reverse(); expect(projectSimulation(reversed, snapshot, draft, null).alternative).toEqual(p.alternative);
  });
  it("preserves sampled zero versus the adverse analytical width effect without rounding the effect to zero", () => {
    const { wire } = context(); expect(wire.probability_delta_pp.win).toBe(0); expect(wire.sensitivity.nominal_delta_pp.win).toBeLessThan(0);
    expect(pp(wire.sensitivity.nominal_delta_pp.win)).toBe("−0.044 pp"); expect(pct(.1234, 1)).toBe("12.3%"); expect(pp(-2.3)).toBe("−2.3 pp");
  });
  it("rejects absent baseline/alternative and malformed numeric/uncertainty fields atomically", () => {
    for (const field of ["baseline", "alternative", "sensitivity", "metadata"]) { const r: Record<string, unknown> = structuredClone(fixture.cases.home_modified.result); delete r[field]; expect(() => decodeSimulation(r)).toThrow(ApiError); }
    const invalid = structuredClone(fixture.cases.home_modified.result); invalid.baseline.probabilities.win = 2;
    expect(() => decodeSimulation(invalid)).toThrow(ApiError);
    const missing = structuredClone(fixture.cases.home_modified.result) as unknown as Record<string, unknown>; (missing.baseline as Record<string, unknown>).parameters = [];
    expect(() => decodeSimulation(missing)).toThrow(ApiError);
  });
  it("rejects inconsistent event scores, final score, ordering and percentage-point deltas", () => {
    const r = structuredClone(fixture.cases.home_modified.result); r.probability_delta_pp.win += 1; expect(() => decodeSimulation(r)).toThrow(ApiError);
    const t = structuredClone(fixture.cases.home_modified.result); t.alternative.representative_final_score[0] += 1; expect(() => decodeSimulation(t)).toThrow(ApiError);
    const e = structuredClone(fixture.cases.home_modified.result); e.alternative.representative_timeline[0].running_score[0] += 1; expect(() => decodeSimulation(e)).toThrow(ApiError);
  });
  it("rejects results for another team, snapshot, plan, seed, run count or opposition", () => {
    const { snapshot, draft, wire } = context();
    for (const patch of [{ snapshot_id: "other" }, { seed: 42 }, { runs: 100 }]) expect(() => bindSimulation({ ...wire, ...patch }, snapshot, draft, DEFAULT_SIMULATION)).toThrow(ApiError);
    expect(() => bindSimulation({ ...wire, context: { ...wire.context, controlled_team_id: "Birch" } }, snapshot, draft, DEFAULT_SIMULATION)).toThrow(ApiError);
    expect(() => bindSimulation(wire, snapshot, snapshot.original_tactics, DEFAULT_SIMULATION)).toThrow(ApiError);
    const rival = structuredClone(wire); rival.opposition_policy.fixed_plan.tactics.pressing = 1;
    expect(() => bindSimulation(rival, snapshot, draft, DEFAULT_SIMULATION)).toThrow(ApiError);
  });
});

describe("submission lifecycle, failures and stale responses", () => {
  it("submits only the actual union contract plus bounded seed/runs in one POST", async () => {
    const { snapshot, draft } = context(); const before = JSON.stringify(snapshot.core!.state);
    const fetch = vi.fn(async () => response()); vi.stubGlobal("fetch", fetch);
    const r = await runCoreSimulation(snapshot, draft);
    const opts = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(opts[0]).toBe(`${API_BASE_URL}/simulations`); expect(JSON.parse(opts[1].body as string)).toEqual({ ...validationBody(snapshot.core!, draft), ...DEFAULT_SIMULATION });
    expect(fetch).toHaveBeenCalledTimes(1); expect(JSON.stringify(snapshot.core!.state)).toBe(before); expect(r.core!.simulation_id).toBe(fixture.cases.home_modified.simulation_id);
  });
  it("keeps a missing result header explicit without discarding valid numerical results", async () => {
    const { snapshot, draft } = context(); vi.stubGlobal("fetch", vi.fn(async () => response("home_modified", false)));
    const r = await runCoreSimulation(snapshot, draft); expect(r.core!.simulation_id).toBeNull(); expect(r.delta_pp).toEqual(fixture.cases.home_modified.result.probability_delta_pp);
  });
  it("prevents conflicting duplicate execution and ignores a late cancelled response", async () => {
    const { snapshot, draft } = context(); let finish!: (r: Response) => void;
    const fetch = vi.fn(() => new Promise<Response>((resolve) => { finish = resolve; })); vi.stubGlobal("fetch", fetch);
    const controller = new AbortController(); const first = runCoreSimulation(snapshot, draft, controller.signal).catch((e: unknown) => e);
    await expect(runCoreSimulation(snapshot, draft)).rejects.toMatchObject({ code: "simulation_in_progress" }); expect(fetch).toHaveBeenCalledTimes(1);
    controller.abort(); finish(response()); expect(await first).toMatchObject({ name: "AbortError" });
    vi.stubGlobal("fetch", vi.fn(async () => response())); await expect(runCoreSimulation(snapshot, draft)).resolves.toHaveProperty("core");
  });
  it("preserves the draft and releases submission lock on backend busy/validation/network failures", async () => {
    const { snapshot, draft } = context(); const before = JSON.stringify(draft);
    for (const status of [422, 503]) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: status === 503 ? "simulation_busy" : "invalid_tactics", message: "Cannot run" } }), { status })));
      await expect(runCoreSimulation(snapshot, draft)).rejects.toMatchObject({ status }); expect(JSON.stringify(draft)).toBe(before);
    }
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); })); await expect(runCoreSimulation(snapshot, draft)).rejects.toMatchObject({ code: "network_error" });
    vi.stubGlobal("fetch", vi.fn(async () => response())); await expect(runCoreSimulation(snapshot, draft)).resolves.toHaveProperty("baseline");
  });
  it("rejects unsafe or unsupported numeric parameters before requesting anything", async () => {
    const { snapshot, draft } = context(); const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    for (const config of [{ seed: -1, runs: 2000 }, { seed: Number.MAX_SAFE_INTEGER + 1, runs: 2000 }, { seed: 1, runs: 10001 }, { seed: 1, runs: 1.5 }]) await expect(runCoreSimulation(snapshot, draft, undefined, config)).rejects.toMatchObject({ code: "invalid_parameters" });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("creates independent client result identities for repeated deterministic experiments", async () => {
    const { snapshot, draft } = context(); vi.stubGlobal("fetch", vi.fn(async () => response()));
    const first = await runCoreSimulation(snapshot, draft); const second = await runCoreSimulation(snapshot, draft);
    expect(first.id).not.toBe(second.id); expect(first.core!.wire).toEqual(second.core!.wire); expect(first.core!.simulation_id).toBe(second.core!.simulation_id);
  });
});

describe("bounded browser-session result recovery and stale labeling", () => {
  it("round-trips full engine evidence and the server reference without any GET-result request", () => {
    storage(); const { snapshot, draft, wire, c } = context(); const r = projectSimulation(wire, snapshot, draft, c.simulation_id); const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    simulationStore.set(r); const recovered = simulationStore.get(r.id);
    expect(recovered.core!.wire).toEqual(wire); expect(recovered.core!.simulation_id).toBe(c.simulation_id); expect(recovered.core!.session.core!.snapshot_id).toBe(snapshot.core!.snapshot_id); expect(fetch).not.toHaveBeenCalled();
  });
  it("does not revive legacy mock storage or fabricated/incomplete result envelopes", () => {
    const map = storage(); map.set("xicraft:result:old-mock", JSON.stringify({ id: "old-mock" }));
    expect(() => simulationStore.get("old-mock")).toThrow(ApiError);
    map.set(`xicraft:completed-simulations:v1:${API_BASE_URL}`, JSON.stringify({ version: 1, results: [{ id: "result-bad", core: { api_base: API_BASE_URL } }] }));
    expect(() => simulationStore.get("result-bad")).toThrow(ApiError);
  });
  it("retains a new completed comparison in memory when quota failure leaves older storage intact", () => {
    const values = storage(); const { snapshot, draft, wire, c } = context();
    const first = projectSimulation(wire, snapshot, draft, c.simulation_id); simulationStore.set(first);
    const oldText = values.get(`xicraft:completed-simulations:v1:${API_BASE_URL}`);
    vi.stubGlobal("window", { sessionStorage: { getItem: () => oldText, setItem: () => { throw new Error("Quota exceeded"); }, removeItem: () => {} } });
    const second = projectSimulation(wire, snapshot, draft, c.simulation_id); simulationStore.set(second);
    expect(simulationStore.get(second.id).id).toBe(second.id); expect(simulationStore.get(first.id).id).toBe(first.id);
  });
  it("isolates teams and snapshots and retains at most eight completed comparisons", () => {
    storage(); const h = context(); const a = context("away_modified");
    const away = projectSimulation(a.wire, a.snapshot, a.draft, a.c.simulation_id); simulationStore.set(away);
    expect(simulationStore.list(h.snapshot.id)).toEqual([]);
    for (let i = 0; i < 9; i++) simulationStore.set(projectSimulation(h.wire, h.snapshot, h.draft, h.c.simulation_id));
    expect(simulationStore.list(h.snapshot.id)).toHaveLength(8); expect(() => simulationStore.get(away.id)).toThrow(ApiError);
  });
  it("marks edited, reset, opposite-team and different-snapshot drafts stale without changing old results", () => {
    storage(); const { snapshot, draft, wire, c } = context(); const r = projectSimulation(wire, snapshot, draft, c.simulation_id); const before = JSON.stringify(r.core!.wire);
    expect(resultIsStale(r, snapshot, draft)).toBe(false); expect(resultIsStale(r, snapshot, snapshot.original_tactics)).toBe(true);
    const edited = { ...draft, team: { ...draft.team, tempo: "1" } }; expect(resultIsStale(r, snapshot, edited)).toBe(true);
    expect(resultIsStale(r, context("away_modified").snapshot, draft)).toBe(true);
    const changedCheckpoint = structuredClone(snapshot); changedCheckpoint.core!.state.teams[0].evidence.shots = 99;
    expect(resultIsStale(r, changedCheckpoint, draft)).toBe(true);
    draftStore.set(snapshot.id, edited, snapshot); draftStore.clear(snapshot.id); expect(draftStore.get(snapshot.id, snapshot)).toBeNull();
    expect(JSON.stringify(r.core!.wire)).toBe(before); expect(r.core!.plan_identity).toBe(simulationPlanIdentity(snapshot, draft));
  });
});
