import { describe, expect, it } from "vitest";
import { coreMatches, coreSnapshots } from "@/lib/api/core";
import { advisoryApi, diagnosisTarget, explanationTarget } from "@/lib/api/advisory";
import { API_BASE_URL, IS_MOCK } from "@/lib/api/client";
import { runCoreSimulation } from "@/lib/api/simulation";

if (process.env.XICRAFT_CORE_SMOKE_AUTHORIZED !== "offline" || IS_MOCK || !["127.0.0.1", "localhost"].includes(new URL(API_BASE_URL).hostname)) throw new Error("Explicit offline loopback smoke required, with provider and AI disabled.");

describe("Phase 5D actual offline FastAPI advisory", () => {
  it("checks service readiness without equating configuration with health", async () => {
    const status = await advisoryApi.status(); expect(status.availability).toBe("disabled"); expect(status.fallback_available).toBe(true);
  });
  it("diagnoses either team from both authored checkpoints and explains completed immutable comparisons", async () => {
    const list = await coreMatches.list("demo");
    for (const match of list.matches) for (const side of ["home", "away"] as const) {
      const snapshot = await coreSnapshots.create(match.id, side); const before = JSON.stringify(snapshot);
      const diagnosis = await advisoryApi.analyze(diagnosisTarget(snapshot));
      expect(diagnosis.metadata.controlled_team_id).toBe(snapshot.core!.controlled_team_id); expect(diagnosis.metadata.response_source).toBe("deterministic"); expect(diagnosis.metadata.fallback_reason).toBe("disabled");
      const result = await runCoreSimulation(snapshot, snapshot.original_tactics); const resultBefore = JSON.stringify(result);
      const explanation = await advisoryApi.analyze(explanationTarget(result));
      expect(explanation.metadata.simulation_id).toBe(result.core!.simulation_id); expect(explanation.metadata.snapshot_id).toBe(result.core!.wire.snapshot_id);
      expect(explanation.sections.map((s) => s.section)).toContain("limitations"); expect(JSON.stringify(snapshot)).toBe(before); expect(JSON.stringify(result)).toBe(resultBefore);
    }
  });
  it("reports unknown server references without reconstructing evidence or simulating", async () => {
    await expect(advisoryApi.analyze({ analysis_type: "explanation", snapshot_id: "unknown", controlled_team_id: "Aster", simulation_id: "unknown", key: "unknown" })).rejects.toMatchObject({ status: 404 });
  });
  it("keeps installed replay evidence local and preserves its snapshot identity", async () => {
    const list = await coreMatches.list("historical");
    if (!list.matches.length) { expect(list.state).toBe("replay_unavailable"); return; }
    const snapshot = await coreSnapshots.create(list.matches[0].id, "home");
    const a = await advisoryApi.analyze(diagnosisTarget(snapshot)); expect(a.metadata.snapshot_id).toBe(snapshot.core!.snapshot_id); expect(a.metadata.response_source).toBe("deterministic");
  });
});
