import { describe, expect, it } from "vitest";
import { createSnapshot, getSnapshot, MockError, simulate, validate } from "@/lib/mock/engine";
import { swapSlots } from "@/lib/tactics";
import { CATALOGUE } from "@/lib/mock/catalogue";

const now = Date.now();
const snap = createSnapshot("demo-kingsmere-ironbridge", "home", now);
const attacking = { ...snap.original_tactics, team: { ...snap.original_tactics.team, mentality: "balanced" } };

describe("snapshots", () => {
  it("round-trips by id and keeps the original immutable", () => {
    const again = getSnapshot(snap.id, now + 1000);
    expect(again.original_tactics).toEqual(snap.original_tactics);
  });
  it("expires after two hours", () => {
    expect(() => getSnapshot(snap.id, now + 3 * 3600e3)).toThrowError(MockError);
  });
  it("refuses ineligible matches", () => {
    expect(() => createSnapshot("demo-westbrook-ardent", "home")).toThrowError(/regulation time/);
  });
});

describe("validation", () => {
  it("accepts the original tactics", () => {
    expect(validate(snap, snap.original_tactics).valid).toBe(true);
  });
  it("rejects moving the goalkeeper out of goal", () => {
    const { draft } = swapSlots(CATALOGUE, snap.original_tactics, "gk", "lst");
    const v = validate(snap, draft);
    expect(v.valid).toBe(false);
    expect(v.errors.map((e) => e.code)).toContain("goalkeeper_slot");
  });
  it("rejects duplicate players and unknown catalogue values", () => {
    const a = snap.original_tactics.assignments;
    const v = validate(snap, { ...snap.original_tactics, assignments: { ...a, lst: a.rst! }, team: { ...snap.original_tactics.team, tempo: "warp" } });
    expect(v.errors.map((e) => e.code)).toEqual(expect.arrayContaining(["duplicate_player", "invalid_option"]));
  });
});

describe("simulation", () => {
  const r = simulate(snap, attacking, "k1");
  it("returns probabilities that sum to one", () => {
    for (const s of [r.baseline, r.alternative]) {
      const p = s.probabilities;
      expect(p.win + p.draw + p.loss).toBeCloseTo(1, 6);
    }
  });
  it("is deterministic for the same snapshot and tactics", () => {
    expect(simulate(snap, attacking, "k1").alternative).toEqual(r.alternative);
  });
  it("keeps the nominal delta inside the tested sensitivity range", () => {
    const [lo, hi] = r.sensitivity.tested_range_pp;
    expect(r.sensitivity.nominal_win_delta_pp).toBeGreaterThanOrEqual(lo);
    expect(r.sensitivity.nominal_win_delta_pp).toBeLessThanOrEqual(hi);
  });
  it("produces a consistent hypothetical timeline", () => {
    const goals = r.timeline.events.filter((e) => e.type === "goal").length;
    const t = r.timeline;
    expect(t.final_score.home + t.final_score.away - t.initial_score.home - t.initial_score.away).toBe(goals);
    expect(t.events.every((e, i, all) => i === 0 || all[i - 1]!.minute <= e.minute)).toBe(true);
  });
  it("refuses invalid tactics", () => {
    const { draft } = swapSlots(CATALOGUE, snap.original_tactics, "gk", "lst");
    expect(() => simulate(snap, draft, "k2")).toThrowError(/validation/);
  });
});
