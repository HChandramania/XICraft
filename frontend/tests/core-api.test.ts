import { afterEach, describe, expect, it, vi } from "vitest";
import fixtures from "./fixtures/core-contracts.json";
import { ApiError, request } from "@/lib/api/client";
import { coreCatalogue, coreMatches, coreSnapshots, coreValidate, matchKey, parseMatchKey, parseSessionKey, planChanges, sessionKey, toDraft, toPlan, validationBody } from "@/lib/api/core";
import { decodeCatalog, decodeContext, decodeDemo, decodeState, decodeStored } from "@/lib/api/contracts";
import { changedFields, swapSlots, switchFormation } from "@/lib/tactics";
import { draftStore } from "@/lib/session-store";
import { aiApi, simulationApi } from "@/lib/api";
import type { Snapshot } from "@/types/api";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
function service() {
  const fetch = vi.fn(async (url: string | URL | Request, opts?: RequestInit) => {
    const path = new URL(String(url)).pathname;
    if (path.endsWith("/demo/scenarios")) return json(fixtures.summaries);
    if (path.endsWith("/demo/scenarios/S02")) return json(fixtures.demos.S02);
    if (path.endsWith("/demo/scenarios/S04")) return json(fixtures.demos.S04);
    if (path.endsWith("/catalog/tactics")) return json(fixtures.catalogue);
    if (path.endsWith("/snapshot") || path.endsWith("/snapshots/snapshot-fictional-contract")) return json(fixtures.stored);
    if (path.endsWith("/matches/historical/fictional-replay")) return json(fixtures.context);
    if (path.endsWith("/simulations/validate")) { expect(opts?.method).toBe("POST"); return json(fixtures.validation); }
    return json({ error: { code: "not_found", message: "Unknown fixture route" } }, 404);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("actual backend contract fixtures", () => {
  it("accepts the complete older catalogue during restart rollout without accepting incomplete or unknown catalogues", () => {
    const legacy = structuredClone(fixtures.catalogue); legacy.formations = legacy.formations.filter((f) => f.formation_id !== "3-4-2-1");
    expect(decodeCatalog(legacy).formations).toHaveLength(5);
    expect(() => decodeCatalog({ ...legacy, formations: legacy.formations.slice(1) })).toThrow(ApiError);
    expect(() => decodeCatalog({ ...legacy, formations: [...legacy.formations, { ...legacy.formations[0], formation_id: "2-3-5" }] })).toThrow(ApiError);
  });
  it("decodes and switches to the added 3-4-2-1 template without inventing or duplicating players", async () => {
    service(); const c = await coreCatalogue.get(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home");
    const before = JSON.stringify(s.core!.state); const template = c.formations.find((f) => f.id === "3-4-2-1")!;
    expect(template.slots.map((s) => s.role)).toEqual(["GK", "CB", "CB", "CB", "WB", "CM", "CM", "WB", "AM", "AM", "ST"]);
    const changed = switchFormation(c, s.original_tactics, template.id, s.squad);
    expect(changed.issue).toBeUndefined(); expect(toPlan(changed.draft).formation).toBe("3-4-2-1");
    expect(new Set(Object.values(changed.draft.assignments)).size).toBe(11);
    expect(Object.values(changed.draft.assignments).sort()).toEqual(s.squad.map((p) => p.id).sort());
    expect(JSON.stringify(s.core!.state)).toBe(before);
  });
  it("accepts Python-model demos/catalogue/provider-shaped contexts, without provider data", () => {
    expect(decodeDemo(fixtures.demos.S02).snapshot.teams).toHaveLength(2);
    expect(decodeDemo(fixtures.demos.S04).snapshot.snapshot_id).toBe("S04-late");
    expect(decodeCatalog(fixtures.catalogue).formations).toHaveLength(6);
    expect(decodeContext(fixtures.context).eligible).toBe(true);
    expect(decodeStored(fixtures.stored).snapshot_id).toBe("snapshot-fictional-contract");
  });
  it("rejects malformed, inconsistent and unknown contracts before rendering", () => {
    expect(() => decodeDemo({ ...fixtures.demos.S02, synthetic: false })).toThrow(ApiError);
    expect(() => decodeState({ ...fixtures.demos.S02.snapshot, score: [999, 0] })).toThrow(ApiError);
    expect(() => decodeState({ ...fixtures.demos.S02.snapshot, teams: [] })).toThrow(ApiError);
    expect(() => decodeStored({ ...fixtures.stored, snapshot_id: "other" })).toThrow(ApiError);
    expect(() => decodeStored({ ...fixtures.stored, expires_at_utc: "not-a-date" })).toThrow(ApiError);
    expect(() => decodeCatalog({ ...fixtures.catalogue, team_controls: [] })).toThrow(ApiError);
  });
});
describe("discovery and match identity", () => {
  it("accepts encoded Next route segments once and preserves literal percent sequences in resource IDs", () => {
    const id = "fixture%2Fsegment%25"; const match = matchKey("historical", id);
    expect(parseMatchKey(match)).toEqual(["historical", id]);
    expect(parseMatchKey(encodeURIComponent(match))).toEqual(["historical", id]);
    const session = sessionKey("historical", id, "checkpoint%2F1", "team%25");
    expect(parseSessionKey(session)).toEqual(["historical", id, "checkpoint%2F1", "team%25"]);
    expect(parseSessionKey(encodeURIComponent(session))).toEqual(parseSessionKey(session));
    expect(() => parseMatchKey(encodeURIComponent(encodeURIComponent(match)))).toThrow(ApiError);
    expect(() => parseMatchKey("%5B%invalid")).toThrow(ApiError);
  });
  it("hydrates backend-authored demos, never the independent mock catalogue", async () => {
    const fetch = service(); const list = await coreMatches.list("demo");
    expect(list.matches).toHaveLength(2);
    expect(list.matches.map((m) => parseMatchKey(m.id))).toEqual([["demo", "S02"], ["demo", "S04"]]);
    expect(list.matches[0].home.name).toBe("Aster FC"); expect(list.fetched_at).toBeNull();
    expect(fetch.mock.calls.every(([url]) => !String(url).includes("mock"))).toBe(true);
  });
  it("supports genuinely empty demo inventory", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json([])));
    expect((await coreMatches.list("demo")).state).toBe("empty");
  });
  it("does not substitute mock data when the backend fails", async () => {
    const fetch = vi.fn(async () => { throw new TypeError("offline"); }); vi.stubGlobal("fetch", fetch);
    await expect(coreMatches.list("demo")).rejects.toMatchObject({ code: "network_error" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("handles HTTP200 live unavailability separately from an empty partial scan", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "PROVIDER_UNAVAILABLE", provider_available: false, fixtures: [], partial: true, cache_stale: false, message: "Disabled" })));
    expect((await coreMatches.list("live")).state).toBe("provider_unavailable");
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "NO_LIVE_MATCHES_VERIFIED", provider_available: true, fixtures: [], partial: true, cache_stale: false, retrieved_at_utc: "2026-12-06T00:00:00Z", limitations: ["Current UTC date only"] })));
    const result = await coreMatches.list("live"); expect(result.state).toBe("empty"); expect(result.coverage).toBe("partial"); expect(result.message).toContain("not a complete live inventory");
  });
  it("shows live metadata without claiming eligibility or acquiring details", async () => {
    const fetch = vi.fn(async () => json({ status: "LIVE_MATCHES_AVAILABLE", provider_available: true, partial: true, cache_stale: true, retrieved_at_utc: "2026-12-06T00:00:00Z", fixtures: [{ match_id: "m1", provider_match_id: "m1", competition: null, home_team: { id: "A", name: "Aster" }, away_team: { id: "B", name: "Birch" }, score: [1, 0], clock: { minute: 40 }, status: "started" }] })); vi.stubGlobal("fetch", fetch);
    const r = await coreMatches.list("live"); expect(r.matches[0].eligibility).toMatchObject({ eligible: false, unchecked: true }); expect(r.stale).toBe(true); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("decodes local-only historical inventory and quarantine/unavailable states", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "HISTORICAL_BUNDLE_UNAVAILABLE", scenarios: [], errors: [{ code: "HISTORICAL_BUNDLE_INVALID", message: "Quarantined" }], synthetic_fallback: "/api/v1/demo/scenarios" })));
    const empty = await coreMatches.list("historical"); expect(empty.state).toBe("replay_unavailable"); expect(empty.message).toContain("Quarantined");
    vi.stubGlobal("fetch", vi.fn(async () => json({ status: "AVAILABLE", scenarios: [{ scenario_id: "fixture", match_id: "provider-m1", teams: ["Aster", "Birch"], minute: 45, score: [0, 1], usage: "local-only; public deployment approval pending" }], errors: [], synthetic_fallback: "/api/v1/demo/scenarios" })));
    const r = await coreMatches.list("historical"); expect(parseMatchKey(r.matches[0].id)).toEqual(["historical", "fixture"]); expect(r.message).toContain("Public packaging remains unapproved");
  });
  it("rejects invalid identifiers before any network request", async () => {
    const fetch = service(); await expect(coreMatches.get("fake-id")).rejects.toMatchObject({ code: "invalid_identifier" });
    expect(() => parseSessionKey('["session-v1","demo","S02","S02"]')).toThrow(ApiError); expect(fetch).not.toHaveBeenCalled();
  });
  it("renders reason-only ineligible context as an actionable error, without invented teams", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ ...fixtures.context, eligible: false, checkpoint: null, eligibility_code: "LINEUP_UNAVAILABLE", eligibility_reason: "Confirmed lineup unavailable" })));
    await expect(coreMatches.get(matchKey("historical", "fictional-replay"))).rejects.toMatchObject({ code: "LINEUP_UNAVAILABLE", message: "Confirmed lineup unavailable" });
  });
});
describe("initialization, immutable lineups and side isolation", () => {
  it("selects either demo team and preserves distinct internal snapshot and source IDs", async () => {
    const fetch = service(); const home = await coreSnapshots.create(matchKey("demo", "S04"), "home"); const away = await coreSnapshots.create(matchKey("demo", "S04"), "away");
    expect(home.core?.snapshot_id).toBe("S04-late"); expect(away.core?.controlled_team_id).toBe("Birch"); expect(home.id).not.toBe(away.id);
    expect((await coreSnapshots.get(away.id)).core).toEqual(away.core); expect(home.expires_at).toBeNull();
    expect(fetch.mock.calls.every(([, opts]) => !opts?.method || opts.method === "GET")).toBe(true);
  });
  it("displays checkpoint players, no fabricated shirt numbers, bench or current shape", async () => {
    service(); const d = await coreMatches.get(matchKey("demo", "S02")); const s = await coreSnapshots.create(d.id, "away");
    expect(d.lineups.home?.players).toHaveLength(11); expect(d.lineups.home?.current_formation).toBeNull();
    expect(s.squad.map((p) => p.id)).toEqual(fixtures.demos.S02.snapshot.teams[1].players.map((p) => p.player_id));
    expect(s.squad.every((p) => p.shirt_number === null && p.eligible_positions?.length)).toBe(true);
    expect(d.provenance.notes.join(" ")).toContain("bench are not exposed"); expect(d.stats.possession).toBeNull(); expect(d.stats.xg).toBeNull();
  });
  it("initializes historical snapshot with an empty body and retrieves without provider details", async () => {
    const fetch = service(); const s = await coreSnapshots.create(matchKey("historical", "fictional-replay"), "away");
    expect(s.core?.content_hash).toBe(fixtures.stored.content_hash);
    expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toEqual({}); expect(String(fetch.mock.calls[0][0])).toContain("/matches/historical/fictional-replay/snapshot");
    const back = await coreSnapshots.get(s.id); expect(back.core?.state).toEqual(fixtures.stored.checkpoint); expect(String(fetch.mock.calls[1][0])).toContain("/snapshots/snapshot-fictional-contract");
  });
  it("rejects a snapshot with a different selected team, source or ID", async () => {
    service(); await expect(coreSnapshots.create(matchKey("demo", "S02"), "home", undefined, "Birch")).rejects.toMatchObject({ code: "invalid_response" });
    await expect(coreSnapshots.get(sessionKey("demo", "S02", "wrong", "Aster"))).rejects.toMatchObject({ code: "invalid_response" });
    await expect(coreSnapshots.get(sessionKey("demo", "S02", fixtures.demos.S02.snapshot.snapshot_id, "not-participating"))).rejects.toMatchObject({ code: "unknown_controlled_team" });
  });
  it("preserves actual provider substitution outcome as the frozen on-pitch set only", async () => {
    const wire = structuredClone(fixtures.stored); const state = wire.checkpoint;
    const old = state.teams[0].players[1].player_id; const incoming = "fictional-prefix-substitute";
    state.teams[0].players[1].player_id = incoming;
    state.teams[0].original_plan.assignments.find((a) => a.player_id === old)!.player_id = incoming;
    wire.context.checkpoint = structuredClone(state);
    vi.stubGlobal("fetch", vi.fn(async () => json(wire)));
    const s = await coreSnapshots.create(matchKey("historical", "fictional-replay"), "home");
    expect(s.squad.some((p) => p.id === incoming)).toBe(true); expect(s.squad.some((p) => p.id === old)).toBe(false); expect(s.squad).toHaveLength(11);
  });
  it("freezes nested checkpoint evidence while leaving the editable draft separate", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home");
    expect(Object.isFrozen(s.core!.state.teams[0].original_plan.tactics)).toBe(true);
    expect(() => { s.core!.state.teams[0].original_plan.tactics.tempo = 1; }).toThrow(TypeError);
    const before = s.core!.state.teams[0].original_plan.tactics.tempo;
    s.original_tactics.team.tempo = "1"; expect(s.core!.state.teams[0].original_plan.tactics.tempo).toBe(before);
  });
});
describe("catalogue, tactical state and server validation", () => {
  it("round-trips original plans with exact numeric values and sparse instructions", () => {
    const state = decodeDemo(fixtures.demos.S02).snapshot;
    for (const t of state.teams) {
      const plan = structuredClone(t.original_plan); plan.tactics.line = 0.37; plan.instructions = [{ player_id: plan.assignments[0].player_id, action: "hold_position" }];
      expect(toPlan(toDraft(plan))).toEqual(plan);
    }
  });
  it("uses five backend formations, WB, actual action options and scaled layout metadata", async () => {
    service(); const c = await coreCatalogue.get(); expect(c.backend).toBe(true); expect(c.formations.map((f) => f.id)).not.toContain("5-3-2");
    expect(c.formations.flatMap((f) => f.slots).some((s) => s.role === "WB")).toBe(true);
    expect(c.formations[0].slots[0].x).toBe(fixtures.catalogue.formations[0].slots[0].x * 100);
    expect(c.player_instructions.GK[0].options.map((o) => o.value)).toEqual(["hold_position"]);
  });
  it("serializes synthetic validation without seed, runs, side or idempotency fields", async () => {
    const fetch = service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "away");
    const before = JSON.stringify(s.core?.state); const draft = { ...s.original_tactics, team: { ...s.original_tactics.team, tempo: "1" } };
    const v = await coreValidate(s, draft); const body = JSON.parse(fetch.mock.calls.at(-1)![1]!.body as string);
    expect(Object.keys(body).sort()).toEqual(["alternative", "controlled_team_id", "snapshot"]);
    expect(body.controlled_team_id).toBe("Birch"); expect(body.alternative.tactics.tempo).toBe(1); expect(v.warnings[0].message).toBe(fixtures.validation.warnings[0]); expect(JSON.stringify(s.core?.state)).toBe(before);
  });
  it("uses stored snapshot reference, not client provider evidence, for validation", async () => {
    service(); const s = await coreSnapshots.create(matchKey("historical", "fictional-replay"), "home"); const b = validationBody(s.core!, s.original_tactics);
    expect(b).toEqual({ snapshot_id: "snapshot-fictional-contract", controlled_team_id: "Aster", alternative: fixtures.stored.checkpoint.teams[0].original_plan }); expect(b).not.toHaveProperty("snapshot");
  });
  it("preserves unknown missing-vs-zero statistics and rejects mock instruction values", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home");
    expect(() => toPlan({ ...s.original_tactics, team: { ...s.original_tactics.team, tempo: "fast" } })).toThrow(ApiError);
    expect(() => toPlan({ ...s.original_tactics, player_instructions: { [s.squad[0].id]: { distribution: "long" } } })).toThrow(ApiError);
    const wire = structuredClone(decodeDemo(fixtures.demos.S02)); wire.snapshot.teams[0].evidence.shots = 0;
    wire.snapshot.teams[1].evidence.shots = null; vi.stubGlobal("fetch", vi.fn(async () => json(wire)));
    expect((await coreMatches.get(matchKey("demo", "S02"))).stats.shots).toEqual({ home: 0, away: null });
  });
  it("prevents incompatible swaps/formation reassignment without changing the snapshot", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home"); const c = await coreCatalogue.get(); const before = JSON.stringify(s);
    const rejected = swapSlots(c, s.original_tactics, "0", "1", s.squad); expect(rejected.issue).toContain("incompatible"); expect(rejected.draft).toBe(s.original_tactics);
    for (const f of c.formations) { const r = switchFormation(c, s.original_tactics, f.id, s.squad); if (!r.issue) for (const slot of f.slots) expect(s.squad.find((p) => p.id === r.draft.assignments[slot.id])?.eligible_positions).toContain(slot.role); }
    expect(JSON.stringify(s)).toBe(before);
  });
  it("detects removal of a non-neutral action and reports factual changes only", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home"); const pid = s.squad[1].id;
    const before = { ...s.original_tactics, player_instructions: { [pid]: { action: "support_attack" } } }; const after = { ...before, player_instructions: {} };
    expect(changedFields(before, after).any).toBe(true); expect(planChanges(before, after)).toMatchObject([{ kind: "player_instruction", from: "support_attack", to: "hold_position" }]);
  });
  it("keeps missing result retrieval local and advisory deferred without a backend call", async () => {
    const fetch = service(); await expect(simulationApi.get("some-result")).rejects.toMatchObject({ code: "result_not_found" }); await expect(aiApi.status()).rejects.toMatchObject({ code: "mock_only" }); expect(fetch).not.toHaveBeenCalled();
  });
});
describe("transport cancellation, timeouts and malformed responses", () => {
  it("rejects malformed success JSON and wrong shapes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("not json", { status: 200 })));
    await expect(request("/malformed")).rejects.toMatchObject({ code: "invalid_response" });
    vi.stubGlobal("fetch", vi.fn(async () => json({ not: "a demo" })));
    await expect(coreMatches.get(matchKey("demo", "S02"))).rejects.toMatchObject({ code: "invalid_response" });
  });
  it("retains status on malformed errors and exposes actual uppercase expiry contracts", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: { code: 5, message: [] } }, 503)));
    await expect(request("/bad-error")).rejects.toMatchObject({ status: 503, code: "http_503" });
    vi.stubGlobal("fetch", vi.fn(async () => json({ error: { code: "SNAPSHOT_EXPIRED", message: "Expired", details: [] } }, 410)));
    const e = await coreSnapshots.get(sessionKey("live", "m1", "snapshot-expired", "Aster")).catch((e: ApiError) => e);
    expect(e).toMatchObject({ status: 410, code: "SNAPSHOT_EXPIRED", isExpired: true });
  });
  it("times out a hung request without retrying or clearing the draft", async () => {
    vi.useFakeTimers(); const fetch = vi.fn((_url, opts: RequestInit) => new Promise<Response>((_resolve, reject) => opts.signal!.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))))); vi.stubGlobal("fetch", fetch);
    const result = request("/hung", { timeoutMs: 50 }).catch((e: unknown) => e); await vi.advanceTimersByTimeAsync(51);
    expect(await result).toMatchObject({ code: "request_timeout" }); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("a cancelled selection cannot cancel another consumer of the same path", async () => {
    const pending: { signal: AbortSignal; resolve: (r: Response) => void }[] = [];
    vi.stubGlobal("fetch", vi.fn((_url, opts: RequestInit) => new Promise<Response>((resolve, reject) => { pending.push({ signal: opts.signal!, resolve }); opts.signal!.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError"))); })));
    const first = new AbortController(); const second = new AbortController();
    const old = coreMatches.get(matchKey("demo", "S02"), first.signal).catch((e: unknown) => e); const current = coreMatches.get(matchKey("demo", "S02"), second.signal);
    first.abort(); pending[1].resolve(json(fixtures.demos.S02));
    expect(await old).toMatchObject({ name: "AbortError" }); expect((await current).home.name).toBe("Aster FC"); expect(pending[1].signal.aborted).toBe(false);
  });
});
describe("session draft reset and isolation", () => {
  function storage() { const values = new Map<string, string>(); vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) } }); return values; }
  async function context(): Promise<{ home: Snapshot; away: Snapshot; catalogue: Awaited<ReturnType<typeof coreCatalogue.get>> }> { service(); return { home: await coreSnapshots.create(matchKey("demo", "S02"), "home"), away: await coreSnapshots.create(matchKey("demo", "S02"), "away"), catalogue: await coreCatalogue.get() }; }
  it("survives refresh only for the same team/checkpoint and resets independently", async () => {
    const { home, away, catalogue } = await context(); storage(); const changed = { ...home.original_tactics, team: { ...home.original_tactics.team, tempo: "1" } };
    draftStore.set(home.id, changed, home); expect(draftStore.get(home.id, home, catalogue)).toEqual(changed); expect(draftStore.get(away.id, away, catalogue)).toBeNull();
    draftStore.clear(home.id); expect(draftStore.get(home.id, home, catalogue)).toBeNull();
  });
  it("rejects obsolete, tampered or changed-checkpoint session data safely", async () => {
    const { home, catalogue } = await context(); const values = storage(); draftStore.set(home.id, home.original_tactics, home);
    const changed = structuredClone(home); changed.core!.state.minute = 44;
    expect(draftStore.get(home.id, changed, catalogue)).toBeNull();
    const key = [...values.keys()][0]; values.set(key, '{"version":1,"original":3}'); expect(draftStore.get(home.id, home, catalogue)).toBeNull();
    values.set(key, JSON.stringify(home.original_tactics)); expect(draftStore.get(home.id, home, catalogue)).toBeNull();
  });
});
