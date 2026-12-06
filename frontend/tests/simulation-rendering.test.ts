import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import core from "./fixtures/core-contracts.json";
import fixture from "./fixtures/simulation-contracts.json";
import { decodeDemo } from "@/lib/api/contracts";
import { toDraft, toSnapshot } from "@/lib/api/core";
import { decodeSimulation, projectSimulation } from "@/lib/api/simulation";
import { draftStore } from "@/lib/session-store";
import { simulationStore } from "@/lib/simulation-store";
import { OutcomeComparison } from "@/components/results/outcome-comparison";
import { EngineLedger, EngineProvenance, EngineSensitivity } from "@/components/results/engine-details";
import { HypotheticalTimeline, MetricGrid, ScorelineDistribution } from "@/components/results/result-panels";
import { ResultsBody } from "@/components/results/results-view";
import { SimulationActionBar } from "@/components/tactics/sandbox-panels";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => { simulationStore.clear(); vi.unstubAllGlobals(); });
function result() {
  const c = fixture.cases.home_modified; const state = decodeDemo(core.demos.S02).snapshot;
  const snapshot = toSnapshot("demo", "S02", state, "Aster", null, null, null);
  const wire = decodeSimulation(c.result);
  return projectSimulation(wire, snapshot, toDraft(wire.alternative_plan), c.simulation_id);
}
describe("actual engine result presentation", () => {
  it("renders outcome percentages and server percentage-point differences separately", () => {
    const r = result(); const html = renderToStaticMarkup(createElement(OutcomeComparison, { result: r }));
    expect(html).toContain("percentage points"); expect(html).toContain("Baseline win probability"); expect(html).toContain("from your team"); expect(html).toContain(`${(r.baseline.probabilities.win * 100).toFixed(1)}%`);
  });
  it("renders remaining metrics, expected final goals and actual sampled scorelines", () => {
    const r = result(); const metrics = renderToStaticMarkup(createElement(MetricGrid, { result: r }));
    expect(metrics).toContain("Expected remaining goals"); expect(metrics).toContain("Expected final goals"); expect(metrics).toContain("goals per shot");
    const scores = renderToStaticMarkup(createElement(ScorelineDistribution, { result: r, snapshot: r.core!.session })); expect(scores).toContain("Top sampled final scorelines"); expect(scores).toContain("0–1");
  });
  it("shows the adverse analytical effect and native server sensitivity, not a mock robustness category", () => {
    const r = result(); const html = renderToStaticMarkup(createElement(EngineSensitivity, { result: r }));
    expect(html).toContain("−0.044 pp"); expect(html).toContain("Sampled win delta"); expect(html).toContain("±0.000 pp");
    expect(html).toContain("directionally stable across tested assumptions"); expect(html).toContain("Monte Carlo"); expect(html).toContain("not calibrated confidence"); expect(html).not.toContain("Direction holds: improvement");
  });
  it("retains unknown/insufficient sensitivity labels instead of inventing confidence", () => {
    const r = result(); const wire = structuredClone(r.core!.wire); wire.sensitivity.outcomes.win.classification = "insufficient evidence"; wire.sensitivity.evidence_warnings.push("Missing checkpoint shots");
    const p = projectSimulation(wire, r.core!.session, r.core!.submitted_draft, null);
    const html = renderToStaticMarkup(createElement(EngineSensitivity, { result: p })); expect(html).toContain("insufficient evidence"); expect(html).toContain("Missing checkpoint shots");
  });
  it("renders actual ledger units and model provenance without manufactured effect percentages", () => {
    const r = result(); const html = renderToStaticMarkup(createElement(EngineLedger, { result: r })); for (const e of r.core!.wire.rule_ledger) expect(html).toContain(e.variable); expect(html).toContain("logit-quality"); expect(html).toContain("not percentage changes");
    const metadata = renderToStaticMarkup(createElement(EngineProvenance, { result: r })); expect(metadata).toContain(r.core!.simulation_id!); expect(metadata).toContain("20261205"); expect(metadata).toContain("2000"); expect(metadata).toContain("representative run 0");
  });
  it("renders exactly one engine event per shot, with goals flagged rather than duplicated", () => {
    const r = result(); const html = renderToStaticMarkup(createElement(HypotheticalTimeline, { result: r, snapshot: r.core!.session, startMinute: 45 }));
    expect(html).toContain(`${r.core!.wire.alternative.representative_timeline.length} sampled events`); expect(html).toContain("Hypothetical"); expect(html).toContain("Not actual match events"); expect(html).toContain("Scorers and assists are not modelled");
  });
  it("renders loading/disabled execution without a second or automatic action", () => {
    const run = vi.fn(); const html = renderToStaticMarkup(createElement(SimulationActionBar, { changed: true, changeCount: 1, canSimulate: false, validating: false, simulating: true, blockedReason: null, onReset: () => {}, onValidate: () => {}, onSimulate: run }));
    expect(html).toContain("Simulating"); expect(html).toContain("disabled"); expect(run).not.toHaveBeenCalled();
  });
  it("marks earlier configurations visibly and disables new explanations for stale completed results", () => {
    const values = new Map<string, string>(); vi.stubGlobal("window", { location: { href: "http://localhost:3000/results/test" }, sessionStorage: { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) } });
    const r = result(); const snapshot = r.core!.session; draftStore.set(snapshot.id, snapshot.original_tactics, snapshot);
    const html = renderToStaticMarkup(createElement(ResultsBody, { result: r, snapshot })); expect(html).toContain("Earlier tactical configuration"); expect(html).toContain("New explanation requests are disabled"); expect(html).toContain("Explain this result"); expect(html).not.toContain("Actual final score");
  });
});
