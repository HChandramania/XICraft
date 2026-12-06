import { afterEach, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { request } from "@/lib/api/client";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
it("explains even a non-JSON429 without automatic retries", async () => {
  const fetch = vi.fn(async () => new Response("busy", { status: 429 })); vi.stubGlobal("fetch", fetch);
  await expect(request('/simulations', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 429, message: expect.stringContaining('Your changes are preserved') });
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("omits historical source navigation in a public build", async () => {
  vi.stubEnv('NEXT_PUBLIC_RELEASE_MODE', 'true'); vi.resetModules();
  const { Hero } = await import('@/components/matches/hero');
  const html = renderToStaticMarkup(createElement(Hero, { featured: null, featuredLoading: false, source: 'demo', onPickSource: vi.fn(), search: '', onSearch: vi.fn() }));
  expect(html).not.toContain('Historical'); expect(html).toContain('Demo');
});
it("disables the development mock API before retaining request state in a public build", async () => {
  vi.stubEnv('NEXT_PUBLIC_RELEASE_MODE', 'true'); vi.resetModules();
  const { POST } = await import('@/app/api/mock/[...path]/route');
  const response = await POST(new Request('http://localhost/api/mock/simulations', { method: 'POST', body: '{}' }), { params: Promise.resolve({ path: ['simulations'] }) });
  expect(response.status).toBe(404);
});
