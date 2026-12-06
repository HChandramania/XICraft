import { describe, expect, it } from "vitest";
import { coreCatalogue, coreMatches, coreSnapshots, coreValidate, parseMatchKey, toPlan } from "@/lib/api/core";
import { API_BASE_URL, IS_MOCK } from "@/lib/api/client";

if (process.env.XICRAFT_CORE_SMOKE_AUTHORIZED !== "offline" || IS_MOCK || !["127.0.0.1", "localhost"].includes(new URL(API_BASE_URL).hostname)) {
  throw new Error("Explicit offline loopback smoke required. Start backend with PITCHAPI_ENABLED=false and AI_ENABLED=false; set XICRAFT_CORE_SMOKE_AUTHORIZED=offline.");
}
describe("Phase 5B actual FastAPI core smoke (no simulation or AI)", () => {
  it("completes each authored demo and both selected teams through real server validation", async () => {
    const list = await coreMatches.list("demo"); const catalogue = await coreCatalogue.get();
    expect(catalogue.formations).toHaveLength(6); expect(list.matches).toHaveLength(2);
    for (const option of list.matches) {
      const match = await coreMatches.get(option.id);
      expect(match.eligibility.eligible).toBe(true);
      for (const side of ["home", "away"] as const) {
        const session = await coreSnapshots.create(match.id, side, undefined, match[side].id);
        const original = JSON.stringify(session.core!.state);
        const recovered = await coreSnapshots.get(session.id);
        expect(recovered.core).toEqual(session.core);
        expect(toPlan(session.original_tactics)).toEqual(session.core!.state.teams[side === "home" ? 0 : 1].original_plan);
        expect((await coreValidate(session, session.original_tactics)).valid).toBe(true);
        const changed = { ...session.original_tactics, team: { ...session.original_tactics.team, width: "1", pressing: "0" } };
        expect((await coreValidate(session, changed)).valid).toBe(true);
        expect(JSON.stringify(session.core!.state)).toBe(original);
      }
    }
  });
  it("handles disabled acquisition without substituting mock live matches", async () => {
    const live = await coreMatches.list("live");
    expect(live.state).toBe("provider_unavailable"); expect(live.matches).toEqual([]);
  });
  it("loads available local-only replay through stored-snapshot validation, or reports unavailable", async () => {
    const replay = await coreMatches.list("historical");
    if (!replay.matches.length) { expect(replay.state).toBe("replay_unavailable"); return; }
    const option = replay.matches[0]; expect(parseMatchKey(option.id)[0]).toBe("historical");
    const match = await coreMatches.get(option.id); const session = await coreSnapshots.create(match.id, "away", undefined, match.away.id);
    expect(session.is_synthetic).toBe(false); expect(session.core?.state.source_type).toBe("historical");
    expect(session.core?.content_hash).toMatch(/^[a-f0-9]{64}$/);
    expect((await coreSnapshots.get(session.id)).core).toEqual(session.core);
    expect((await coreValidate(session, session.original_tactics)).valid).toBe(true);
  });
});
