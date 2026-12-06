import { describe, expect, it } from "vitest";
import { API_BASE_URL, IS_MOCK } from "@/lib/api/client";

if (process.env.XICRAFT_CORE_SMOKE_AUTHORIZED !== "offline" || IS_MOCK || !["127.0.0.1", "localhost"].includes(new URL(API_BASE_URL).hostname)) throw new Error("Explicit offline loopback acceptance required.");
const post = (path: string, body: unknown) => fetch(`${API_BASE_URL}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("Phase 5E actual HTTP release boundaries", () => {
  it("reports health and disabled optional services without credentials in the response", async () => {
    const health = await fetch(`${new URL(API_BASE_URL).origin}/health`); expect(health.status).toBe(200); expect((await health.json()).status).toBe("ok");
    const status = await (await fetch(`${API_BASE_URL}/ai/status`)).json(); expect(status.availability).toBe("disabled"); expect(status).not.toHaveProperty("api_key");
    const live = await (await fetch(`${API_BASE_URL}/matches/live`)).json(); expect(live.provider_available).toBe(false); expect(live.fixtures).toEqual([]);
  });
  it("allows only configured CORS origins and exposes the trusted result header", async () => {
    const preflight = await fetch(`${API_BASE_URL}/ai/diagnose`, { method: "OPTIONS", headers: { Origin: "http://127.0.0.1:3105", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" } });
    expect(preflight.status).toBe(200); expect(preflight.headers.get("access-control-allow-origin")).toBe("http://127.0.0.1:3105");
    const denied = await fetch(`${API_BASE_URL}/ai/diagnose`, { method: "OPTIONS", headers: { Origin: "https://unapproved.invalid", "Access-Control-Request-Method": "POST" } }); expect(denied.status).toBe(400); expect(denied.headers.get("access-control-allow-origin")).toBeNull();
    const response = await fetch(`${API_BASE_URL}/ai/status`, { headers: { Origin: "http://127.0.0.1:3105" } }); expect(response.headers.get("access-control-expose-headers")).toContain("X-XICraft-Simulation-Id");
  });
  it("rejects malformed, oversized and unbounded simulation inputs before numerical execution", async () => {
    const demo = await (await fetch(`${API_BASE_URL}/demo/scenarios/S02`)).json();
    const body = { snapshot: demo.snapshot, controlled_team_id: "Aster", alternative: demo.suggested_alternative, runs: 10001 };
    expect((await post("/simulations", body)).status).toBe(422);
    const illegal = { ...body, runs: 2000, alternative: { ...demo.suggested_alternative, tactics: { ...demo.suggested_alternative.tactics, width: 99 } } };
    expect((await post("/simulations/validate", illegal)).status).toBe(422); expect((await post("/simulations", illegal)).status).toBe(422);
    expect((await post("/simulations", { padding: "x".repeat(65537) })).status).toBe(413);
    const malformed = await fetch(`${API_BASE_URL}/simulations`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" }); expect(malformed.status).toBe(422);
  });
  it("rejects unsupported AI evidence/mutation fields and unknown references without fabricated output", async () => {
    expect((await post("/ai/diagnose", { snapshot_id: "demo:S02", controlled_team_id: "other-team" })).status).toBe(422);
    expect((await post("/ai/explain", { simulation_id: "unknown", probabilities: { win: 1 } })).status).toBe(422);
    expect((await post("/ai/explain", { simulation_id: "unknown" })).status).toBe(404);
    expect((await fetch(`${API_BASE_URL}/simulations/unknown`)).status).toBe(404);
    expect((await post("/ai/interpret", { instruction: "change tactics" })).status).toBe(404);
  });
});
