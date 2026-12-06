/**
 * MOCK BACKEND (development only).
 *
 * A tiny server-side stand-in for the FastAPI service so the full journey can
 * be built and demonstrated with clearly labelled synthetic data. Point
 * NEXT_PUBLIC_API_BASE_URL at the real backend to bypass it entirely.
 *
 * Optional `x-mock-scenario` header exercises UI states:
 *   empty | error | stale | slow | ai_error
 */
import { NextResponse } from "next/server";
import type { MatchListResponse, MatchSource, SimulationResult, TacticsDraft } from "@/types/api";
import { CATALOGUE } from "@/lib/mock/catalogue";
import { DEMO_MATCHES, toDetail, toSummary } from "@/lib/mock/fixtures";
import { MockError, createSnapshot, diagnosis, explanation, getSnapshot, simulate, validate } from "@/lib/mock/engine";
import { PUBLIC_RELEASE } from "@/lib/release";

type Store = { results: Map<string, SimulationResult>; idempotency: Map<string, string> };
const g = globalThis as unknown as { __xicraftMock?: Store };
const store: Store = (g.__xicraftMock ??= { results: new Map(), idempotency: new Map() });

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function fail(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}

async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new MockError(400, "invalid_body", "Request body must be JSON.");
  }
}

async function handle(req: Request, path: string[]) {
  const scenario = req.headers.get("x-mock-scenario");
  const url = new URL(req.url);
  await sleep(scenario === "slow" ? 2500 : 250 + Math.random() * 350);
  const [head, id, sub] = path;
  const now = new Date().toISOString();

  if (req.method === "GET" && head === "matches" && !id) {
    const source = (url.searchParams.get("source") ?? "demo") as MatchSource;
    if (scenario === "error") return fail(503, "provider_unavailable", "The match provider did not respond.");
    let res: MatchListResponse;
    if (source === "live") {
      res = {
        source,
        state: "provider_unavailable",
        message: "Live provider data isn't approved for public use yet. Live matches will appear here once the data-use gate is cleared.",
        matches: [],
        fetched_at: now,
        stale: false,
        coverage: "none",
      };
    } else if (source === "historical") {
      res = {
        source,
        state: "replay_unavailable",
        message: "Real historical replays are gated by data rights and aren't packaged in this environment.",
        matches: [],
        fetched_at: now,
        stale: false,
        coverage: "none",
      };
    } else {
      const matches = scenario === "empty" ? [] : DEMO_MATCHES.map(toSummary);
      const stale = scenario === "stale";
      res = {
        source,
        state: matches.length ? "ok" : "empty",
        matches,
        fetched_at: stale ? new Date(Date.now() - 18 * 60_000).toISOString() : now,
        stale,
        coverage: stale ? "partial" : "full",
      };
    }
    return NextResponse.json(res);
  }

  if (req.method === "GET" && head === "matches" && id) {
    const m = DEMO_MATCHES.find((x) => x.id === id);
    if (!m) return fail(404, "match_not_found", "We couldn't find that match.");
    return NextResponse.json(toDetail(m, now));
  }

  if (req.method === "GET" && head === "catalogue") return NextResponse.json(CATALOGUE);

  if (req.method === "POST" && head === "snapshots" && !id) {
    const b = await body<{ match_id: string; side: "home" | "away" }>(req);
    return NextResponse.json(createSnapshot(b.match_id, b.side), { status: 201 });
  }

  if (req.method === "GET" && head === "snapshots" && id) return NextResponse.json(getSnapshot(id));

  if (req.method === "POST" && head === "tactics" && id === "validate") {
    const b = await body<{ snapshot_id: string; tactics: TacticsDraft }>(req);
    return NextResponse.json(validate(getSnapshot(b.snapshot_id), b.tactics));
  }

  if (req.method === "POST" && head === "simulations" && !id) {
    const b = await body<{ snapshot_id: string; tactics: TacticsDraft; idempotency_key: string }>(req);
    const prior = store.idempotency.get(b.idempotency_key);
    if (prior && store.results.has(prior)) return NextResponse.json(store.results.get(prior));
    const snap = getSnapshot(b.snapshot_id);
    await sleep(600);
    const result = simulate(snap, b.tactics, b.idempotency_key);
    store.results.set(result.id, result);
    store.idempotency.set(b.idempotency_key, result.id);
    return NextResponse.json(result, { status: 201 });
  }

  if (req.method === "GET" && head === "simulations" && id) {
    const r = store.results.get(id);
    if (!r) return fail(404, "result_not_found", "This result is no longer available. Results are not stored permanently.");
    return NextResponse.json(r);
  }

  if (head === "ai") {
    if (req.method === "GET" && id === "status")
      return NextResponse.json({
        provider_available: false,
        model: null,
        message: "Standalone mock summaries use local deterministic rules; no provider request is made.",
      });
    if (scenario === "ai_error") return fail(503, "ai_unavailable", "The analysis service is temporarily unavailable.");
    await sleep(700);
    if (req.method === "POST" && id === "diagnosis") {
      const b = await body<{ snapshot_id: string }>(req);
      return NextResponse.json(diagnosis(getSnapshot(b.snapshot_id)));
    }
    if (req.method === "POST" && id === "explanation") {
      const b = await body<{ result_id: string }>(req);
      const r = store.results.get(b.result_id);
      if (!r) return fail(404, "result_not_found", "The simulation result for this explanation is no longer available.");
      return NextResponse.json(explanation(r));
    }
  }

  void sub;
  return fail(404, "not_found", `No mock route for ${req.method} /${path.join("/")}`);
}

async function route(req: Request, ctx: RouteContext<"/api/mock/[...path]">) {
  if (PUBLIC_RELEASE) return fail(404, "feature_deferred", "The development mock API is disabled in this release.");
  const { path } = await ctx.params;
  try {
    return await handle(req, path);
  } catch (e) {
    if (e instanceof MockError) return fail(e.status, e.code, e.message, e.details);
    console.error(e);
    return fail(500, "internal_error", "Unexpected mock backend error.");
  }
}

export { route as GET, route as POST };
