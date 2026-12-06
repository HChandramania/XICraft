import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, request } from "@/lib/api/client";

afterEach(() => vi.unstubAllGlobals());

describe("api client", () => {
  it("de-duplicates identical in-flight GETs", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const [a, b] = await Promise.all([request("/x"), request("/x")]);
    expect(a).toEqual(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps structured backend errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { code: "snapshot_expired", message: "Expired" } }), { status: 410 })));
    const err = (await request("/snapshots/s").catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe("snapshot_expired");
    expect(err.isExpired).toBe(true);
  });

  it("reports network failures clearly", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("failed"); }));
    const err = (await request("/y").catch((e: unknown) => e)) as ApiError;
    expect(err.isNetwork).toBe(true);
  });
});
