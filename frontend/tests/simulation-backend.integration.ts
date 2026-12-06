import { describe, expect, it } from "vitest";
import { coreCatalogue, coreMatches, coreSnapshots, coreValidate, toPlan } from "@/lib/api/core";
import { API_BASE_URL, IS_MOCK } from "@/lib/api/client";
import { runCoreSimulation, samePlan } from "@/lib/api/simulation";
import { swapSlots, switchFormation } from "@/lib/tactics";

if (process.env.XICRAFT_CORE_SMOKE_AUTHORIZED !== "offline" || IS_MOCK || !["127.0.0.1", "localhost"].includes(new URL(API_BASE_URL).hostname)) throw new Error("Explicit offline loopback smoke required, with provider and AI disabled.");

describe("Phase 5C actual FastAPI simulation/comparison (no external calls or AI)", () => {
  it("validates and simulates the added 3-4-2-1 catalogue formation through actual HTTP", async () => {
    const list = await coreMatches.list("demo"); const snapshot = await coreSnapshots.create(list.matches[0].id, "home");
    const catalogue = await coreCatalogue.get(); const changed = switchFormation(catalogue, snapshot.original_tactics, "3-4-2-1", snapshot.squad);
    expect(changed.issue).toBeUndefined(); expect((await coreValidate(snapshot, changed.draft)).valid).toBe(true);
    const result = await runCoreSimulation(snapshot, changed.draft);
    expect(result.core!.wire.alternative_plan.formation).toBe("3-4-2-1"); expect(result.core!.wire.baseline_plan).toEqual(snapshot.core!.state.teams[0].original_plan);
    expect(result.core!.wire.opposition_policy.fixed_plan).toEqual(snapshot.core!.state.teams[1].original_plan);
  });
  it("runs both authored demos and either side with exact no-change equality and isolated alternatives", async () => {
    const matches = await coreMatches.list("demo");
    for (const match of matches.matches) for (const side of ["home", "away"] as const) {
      const snapshot = await coreSnapshots.create(match.id, side); const before = JSON.stringify(snapshot.core!.state);
      expect((await coreValidate(snapshot, snapshot.original_tactics)).valid).toBe(true);
      const original = await runCoreSimulation(snapshot, snapshot.original_tactics);
      expect(original.core!.wire.baseline).toEqual(original.core!.wire.alternative);
      expect(original.delta_pp).toEqual({ win: 0, draw: 0, loss: 0 });
      const draft = { ...snapshot.original_tactics, team: { ...snapshot.original_tactics.team, width: "1", tempo: "0" } };
      expect((await coreValidate(snapshot, draft)).valid).toBe(true);
      const changed = await runCoreSimulation(snapshot, draft);
      expect(changed.core!.wire.baseline).toEqual(original.core!.wire.baseline);
      expect(changed.core!.wire.opposition_policy).toEqual(original.core!.wire.opposition_policy);
      expect(samePlan(changed.core!.wire.alternative_plan, toPlan(draft))).toBe(true);
      expect(changed.core!.wire.context.controlled_team_id).toBe(snapshot.core!.controlled_team_id);
      expect(changed.core!.simulation_id).toMatch(/^simulation-[a-f0-9]{64}$/);
      expect(changed.id).not.toBe(original.id); expect(JSON.stringify(snapshot.core!.state)).toBe(before);
    }
  });
  it("supports manual eligible formation, assignment and instruction edits with authoritative validation", async () => {
    const list = await coreMatches.list("demo"); const snapshot = await coreSnapshots.create(list.matches[0].id, "home"); const catalogue = await coreCatalogue.get();
    let draft = snapshot.original_tactics;
    const available = catalogue.formations.find((f) => f.id !== draft.formation && !switchFormation(catalogue, draft, f.id, snapshot.squad).issue);
    expect(available).toBeDefined(); draft = switchFormation(catalogue, draft, available!.id, snapshot.squad).draft;
    const slots = catalogue.formations.find((f) => f.id === draft.formation)!.slots;
    const pair = slots.flatMap((a) => slots.filter((b) => a.id !== b.id && a.role === b.role).map((b) => [a, b] as const))[0];
    expect(pair).toBeDefined(); draft = swapSlots(catalogue, draft, pair[0].id, pair[1].id, snapshot.squad).draft;
    const actionSlot = slots.find((s) => catalogue.player_instructions[s.role][0].options.some((o) => o.value !== "hold_position"))!;
    const player = draft.assignments[actionSlot.id]; const action = catalogue.player_instructions[actionSlot.role][0].options.find((o) => o.value !== "hold_position")!.value;
    draft = { ...draft, player_instructions: { ...draft.player_instructions, [player]: { action } } };
    expect((await coreValidate(snapshot, draft)).valid).toBe(true);
    const result = await runCoreSimulation(snapshot, draft);
    expect(result.core!.wire.alternative_plan.formation).toBe(available!.id); expect(result.core!.wire.alternative_plan.instructions).toContainEqual({ player_id: player, action });
    expect(result.core!.wire.baseline_plan).toEqual(snapshot.core!.state.teams[0].original_plan);
  });
  it("repeats identical inputs reproducibly without changing the frozen baseline", async () => {
    const list = await coreMatches.list("demo"); const snapshot = await coreSnapshots.create(list.matches[0].id, "home");
    const draft = { ...snapshot.original_tactics, team: { ...snapshot.original_tactics.team, width: "1" } };
    const a = await runCoreSimulation(snapshot, draft); const b = await runCoreSimulation(snapshot, draft);
    expect(a.core!.wire).toEqual(b.core!.wire); expect(a.core!.simulation_id).toBe(b.core!.simulation_id); expect(a.id).not.toBe(b.id);
    expect(a.core!.wire.probability_delta_pp.win).toBe(0); expect(a.core!.wire.sensitivity.nominal_delta_pp.win).toBeLessThan(0);
  });
  it("simulates an installed local replay through stored references with no live acquisition, or reports unavailable", async () => {
    const list = await coreMatches.list("historical");
    if (!list.matches.length) { expect(list.state).toBe("replay_unavailable"); return; }
    for (const side of ["home", "away"] as const) {
      const snapshot = await coreSnapshots.create(list.matches[0].id, side); const original = await runCoreSimulation(snapshot, snapshot.original_tactics);
      expect(original.core!.wire.source_type).toBe("historical"); expect(original.core!.wire.baseline).toEqual(original.core!.wire.alternative);
      const draft = { ...snapshot.original_tactics, team: { ...snapshot.original_tactics.team, pressing: "1" } };
      const changed = await runCoreSimulation(snapshot, draft);
      expect(changed.core!.wire.baseline).toEqual(original.core!.wire.baseline); expect(changed.core!.wire.snapshot_id).toBe(snapshot.core!.snapshot_id);
      expect(changed.core!.wire.opposition_policy).toEqual(original.core!.wire.opposition_policy);
    }
  });
});
