import { describe, expect, it } from "vitest";
import { CATALOGUE } from "@/lib/mock/catalogue";
import { createSnapshot } from "@/lib/mock/engine";
import { changedFields, draftKey, formationById, swapSlots, switchFormation } from "@/lib/tactics";

const snap = createSnapshot("demo-harbour-northgate", "home", Date.now());
const original = snap.original_tactics;
const players = (a: Record<string, string>) => Object.values(a).sort();

describe("switchFormation", () => {
  it("keeps all eleven players for every formation", () => {
    for (const f of CATALOGUE.formations) {
      const { draft } = switchFormation(CATALOGUE, original, f.id);
      expect(Object.keys(draft.assignments)).toHaveLength(11);
      expect(new Set(Object.values(draft.assignments)).size).toBe(11);
      expect(players(draft.assignments)).toEqual(players(original.assignments));
      expect(Object.keys(draft.assignments).sort()).toEqual(formationById(CATALOGUE, f.id)!.slots.map((s) => s.id).sort());
    }
  });

  it("keeps the goalkeeper in goal", () => {
    const gk = original.assignments.gk;
    for (const f of CATALOGUE.formations) expect(switchFormation(CATALOGUE, original, f.id).draft.assignments.gk).toBe(gk);
  });

  it("is deterministic", () => {
    expect(switchFormation(CATALOGUE, original, "3-5-2").draft).toEqual(switchFormation(CATALOGUE, original, "3-5-2").draft);
  });

  it("gives every player instructions valid for their new role", () => {
    const { draft } = switchFormation(CATALOGUE, original, "5-3-2");
    const f = formationById(CATALOGUE, "5-3-2")!;
    for (const slot of f.slots) {
      const pid = draft.assignments[slot.id]!;
      const defs = CATALOGUE.player_instructions[slot.role];
      expect(Object.keys(draft.player_instructions[pid]!).sort()).toEqual(defs.map((d) => d.key).sort());
    }
  });

  it("returns the same draft when the formation is unchanged", () => {
    expect(switchFormation(CATALOGUE, original, original.formation).draft).toBe(original);
  });
});

describe("swapSlots", () => {
  it("exchanges two players without duplicating anyone", () => {
    const { draft } = swapSlots(CATALOGUE, original, "lcm", "rw");
    expect(draft.assignments.lcm).toBe(original.assignments.rw);
    expect(draft.assignments.rw).toBe(original.assignments.lcm);
    expect(new Set(Object.values(draft.assignments)).size).toBe(11);
  });

  it("reports a reset when a non-default instruction can't follow the player", () => {
    const pid = original.assignments.st!;
    const withRun = { ...original, player_instructions: { ...original.player_instructions, [pid]: { movement: "in_behind" } } };
    const { resets } = swapSlots(CATALOGUE, withRun, "st", "lcb");
    expect(resets.some((r) => r.playerId === pid && r.keys.includes("movement"))).toBe(true);
  });
});

describe("changedFields / draftKey", () => {
  it("detects no change on the original", () => {
    expect(changedFields(original, original).any).toBe(false);
  });
  it("flags team tactic changes", () => {
    const c = changedFields(original, { ...original, team: { ...original.team, tempo: "slow" } });
    expect(c.any).toBe(true);
    expect([...c.team]).toEqual(["tempo"]);
  });
  it("gives identical drafts the same key regardless of key order", () => {
    const reordered = { ...original, team: Object.fromEntries(Object.entries(original.team).reverse()) as typeof original.team };
    expect(draftKey(snap.id, reordered)).toBe(draftKey(snap.id, original));
    expect(draftKey(snap.id, { ...original, formation: "4-4-2" })).not.toBe(draftKey(snap.id, original));
  });
});
