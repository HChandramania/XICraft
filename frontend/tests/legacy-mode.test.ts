import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.resetModules(); });
it("retains explicit standalone mock discovery, simulation and advisory wrappers", async () => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "/api/mock"); vi.resetModules();
  const fetch = vi.fn<(url: string) => Promise<Response>>(async () => new Response(JSON.stringify({ legacy: true }), { status: 200 })); vi.stubGlobal("fetch", fetch);
  const { IS_MOCK, matchesApi, simulationApi, aiApi } = await import("@/lib/api");
  expect(IS_MOCK).toBe(true); await matchesApi.list("demo"); await simulationApi.get("result"); await aiApi.diagnosis("snapshot");
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(["/api/mock/matches?source=demo", "/api/mock/simulations/result", "/api/mock/ai/diagnosis"]);
});
