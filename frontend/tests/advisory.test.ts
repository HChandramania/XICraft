import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import fixtures from "./fixtures/advisory-contracts.json";
import genuine from "./fixtures/groq-advisory-smoke.json";
import core from "./fixtures/core-contracts.json";
import simulations from "./fixtures/simulation-contracts.json";
import { advisoryApi, decodeAdvisory, diagnosisTarget, explanationTarget } from "@/lib/api/advisory";
import { decodeDemo } from "@/lib/api/contracts";
import { toDraft, toSnapshot } from "@/lib/api/core";
import { decodeSimulation, projectSimulation } from "@/lib/api/simulation";
import { GroundedAdvisoryCard, GroundedAnalysisBody } from "@/components/ai/grounded-advisory-card";
import type { AdvisoryTarget } from "@/types/advisory";

const snapshot = (team = "Aster") => toSnapshot("demo", "S02", decodeDemo(core.demos.S02).snapshot, team, null, null, null);
const t = () => diagnosisTarget(snapshot());
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status });
function fromMetadata(m: { analysis_type: string; snapshot_id: string; controlled_team_id: string; simulation_id: string | null }): AdvisoryTarget {
  return { ...m, analysis_type: m.analysis_type as AdvisoryTarget["analysis_type"], key: JSON.stringify(m) };
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("read-only actual advisory contracts", () => {
  it("accepts genuine validated Groq outputs with exact identities and source attribution", () => {
    for (const run of genuine.runs) {
      const a = decodeAdvisory(run.response, fromMetadata(run.response.metadata));
      expect(a.metadata.response_source).toBe("groq"); expect(a.metadata.fallback_used).toBe(false);
      expect(run.token_usage.total_tokens).toBeGreaterThan(0);
      expect(renderToStaticMarkup(createElement(GroundedAnalysisBody, { analysis: a }))).toContain("Groq · AI-selected analysis");
      expect(Object.isFrozen(a.sections[0].items[0])).toBe(true);
    }
  });
  it("accepts actual offline failure responses without misattributing the test double or fallback", () => {
    for (const [name, response] of Object.entries(fixtures.cases)) {
      const a = decodeAdvisory(response, fromMetadata(response.metadata));
      const html = renderToStaticMarkup(createElement(GroundedAnalysisBody, { analysis: a }));
      for (const section of a.sections) for (const item of section.items) expect(html).toContain(item.evidence_id);
      if (!name.startsWith("success") && !["attacking", "defensive"].includes(name)) {
        expect(a.metadata.response_source).toBe("deterministic"); expect(html).toContain("Deterministic model summary"); expect(html).not.toContain("Groq ·");
      }
      expect(html).not.toContain("Gemini"); expect(html).toContain(a.metadata.evidence_hash);
    }
  });
  it("sends only the original snapshot reference and selected team, regardless of draft edits", async () => {
    const s = snapshot(); const before = JSON.stringify(s);
    const fetch = vi.fn(async () => json(fixtures.cases.disabled_Aster)); vi.stubGlobal("fetch", fetch);
    await advisoryApi.analyze(diagnosisTarget(s));
    expect(fetch.mock.calls[0]).toBeDefined(); expect(JSON.stringify(s)).toBe(before);
    const opts = (fetch.mock.calls as unknown as [string, RequestInit][])[0];
    expect(opts[0]).toMatch(/\/ai\/diagnose$/); expect(JSON.parse(opts[1].body as string)).toEqual({ snapshot_id: "demo:S02", controlled_team_id: "Aster" });
    expect(diagnosisTarget(snapshot("Birch")).key).not.toBe(t().key);
    expect(diagnosisTarget({ ...s, id: "new-session" }).key).not.toBe(t().key);
    expect(diagnosisTarget({ ...s, core: { ...s.core!, snapshot_id: "stored-checkpoint", state: { ...s.core!.state, source_type: "historical" } } }).snapshot_id).toBe("stored-checkpoint");
  });
  it("uses only the retained simulation header, with wire snapshot and team identity", async () => {
    const c = simulations.cases.home_modified; const w = decodeSimulation(c.result);
    const r = projectSimulation(w, snapshot(), toDraft(w.alternative_plan), c.simulation_id); const before = JSON.stringify(r);
    const target = explanationTarget(r); const value = structuredClone(fixtures.cases.attacking);
    Object.assign(value.metadata, { simulation_id: c.simulation_id, snapshot_id: w.snapshot_id });
    const fetch = vi.fn<(url: string, opts?: RequestInit) => Promise<Response>>(async () => json(value)); vi.stubGlobal("fetch", fetch);
    await advisoryApi.analyze(target);
    expect(fetch.mock.calls[0][0]).toMatch(/\/ai\/explain$/);
    expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual({ simulation_id: c.simulation_id });
    expect(target.snapshot_id).toBe(w.snapshot_id); expect(target.simulation_id).not.toBe(r.id); expect(JSON.stringify(r)).toBe(before);
    expect(explanationTarget({ ...r, id: "other-branch" }).key).not.toBe(target.key);
    expect(() => explanationTarget({ ...r, core: { ...r.core!, simulation_id: null } })).toThrow(/reference/);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each(["snapshot_id", "controlled_team_id", "simulation_id", "analysis_type"])("rejects unrelated %s", (field) => {
    const value = structuredClone(fixtures.cases.disabled_Aster); Object.assign(value.metadata, { [field]: "other-session" });
    expect(() => decodeAdvisory(value, t())).toThrow(/unsupported/);
  });
  it.each([null, {}, { headline: "partial" }])("rejects incomplete payloads", (value) => { expect(() => decodeAdvisory(value, t())).toThrow(); });
  it("rejects contradictory attribution, duplicate sections, malformed evidence and missing qualifications", () => {
    const mutations = [
      (v: typeof fixtures.cases.disabled_Aster) => { v.metadata.response_source = "groq"; },
      (v: typeof fixtures.cases.disabled_Aster) => { v.sections.pop(); },
      (v: typeof fixtures.cases.disabled_Aster) => { v.sections[1] = v.sections[0]; },
      (v: typeof fixtures.cases.disabled_Aster) => { v.sections[0].items[0].evidence_id = "invented"; },
      (v: typeof fixtures.cases.disabled_Aster) => { v.sections[0].items = []; },
      (v: typeof fixtures.cases.disabled_Aster) => { v.sections[0].items[0].text = ""; },
    ];
    for (const mutate of mutations) { const value = structuredClone(fixtures.cases.disabled_Aster); mutate(value); expect(() => decodeAdvisory(value, t())).toThrow(); }
  });
  it("prevents concurrent duplicate requests and permits an explicit retry after failure", async () => {
    let resolve!: (v: Response) => void; const fetch = vi.fn(() => new Promise<Response>((r) => { resolve = r; })); vi.stubGlobal("fetch", fetch);
    const first = advisoryApi.analyze(t()); await expect(advisoryApi.analyze(t())).rejects.toMatchObject({ code: "analysis_busy" });
    await expect(advisoryApi.analyze({ ...t(), key: "another-local-card-same-evidence" })).rejects.toMatchObject({ code: "analysis_busy" });
    resolve(json({ error: { code: "analysis_busy", message: "Try later" } }, 409)); await expect(first).rejects.toMatchObject({ code: "analysis_busy" });
    fetch.mockResolvedValue(json(fixtures.cases.disabled_Aster)); await advisoryApi.analyze(t()); expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("discards late cancelled responses when switching sessions and leaves the new team independent", async () => {
    let resolve!: (v: Response) => void; vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => { resolve = r; })));
    const c = new AbortController(); const pending = advisoryApi.analyze(t(), c.signal); c.abort(); resolve(json(fixtures.cases.disabled_Aster)); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    vi.stubGlobal("fetch", vi.fn(async () => json(fixtures.cases.disabled_Birch))); const next = await advisoryApi.analyze(diagnosisTarget(snapshot("Birch"))); expect(next.metadata.controlled_team_id).toBe("Birch");
  });
  it("bounds transport time and supports retry without automatic provider requests", async () => {
    vi.useFakeTimers(); vi.stubGlobal("fetch", vi.fn((_url, opts) => new Promise((_resolve, reject) => opts.signal.addEventListener("abort", () => reject(new DOMException("cancelled", "AbortError"))))));
    const pending = expect(advisoryApi.analyze(t())).rejects.toMatchObject({ code: "request_timeout" }); await vi.advanceTimersByTimeAsync(35000); await pending;
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("renders manual idle and stale states without triggering any request", () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const html = renderToStaticMarkup(createElement(GroundedAdvisoryCard, { target: t(), scope: "Frozen checkpoint; edited tactics are not assessed." }));
    expect(html).toContain("Diagnose checkpoint"); expect(html).toContain("edited tactics are not assessed"); expect(html).not.toContain("Groq ·");
    const stale = renderToStaticMarkup(createElement(GroundedAdvisoryCard, { target: { ...t(), analysis_type: "explanation" }, stale: true, scope: "Completed result" }));
    expect(stale).toContain("disabled"); expect(stale).toContain("Earlier tactical configuration"); expect(fetch).not.toHaveBeenCalled();
  });
});
