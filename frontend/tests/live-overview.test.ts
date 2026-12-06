import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import fixtures from "./fixtures/core-contracts.json";
import { coreMatches, matchKey } from "@/lib/api/core";
import { decodeContext } from "@/lib/api/contracts";
import { OverviewBody } from "@/components/matches/match-overview";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => vi.unstubAllGlobals());
function context(stale: boolean | null = true) {
  return { ...fixtures.context, match_id: "m_Ab1234", eligible: false, checkpoint: null, provider_stale: stale,
    eligibility_code: "MATCH_CONTEXT_INCONSISTENT", eligibility_reason: "Provider snapshot is stale or freshness is unknown",
    overview: { teams: fixtures.context.checkpoint.teams.map((t) => ({ team_id: t.team_id, name: t.display_name,
      starting_players: t.players.map((p) => ({ player_id: p.player_id, name: p.display_name })) })), score: [1, 0], minute: 63, clock_display: "63'" } };
}
it.each([true, null])("opens reported live details with stale=%s while keeping control unavailable", async (stale) => {
  const c = context(stale); const fetch = vi.fn(async () => new Response(JSON.stringify(c), { status: 200 })); vi.stubGlobal("fetch", fetch);
  const match = await coreMatches.get(matchKey("live", "m_Ab1234"));
  expect(match.eligibility).toMatchObject({ eligible: false, controllable_sides: [] });
  expect(match.provenance.freshness).toBe(stale ? "stale" : "unknown");
  expect(match.lineups.home).toBeNull(); expect(match.stats.xg).toBeNull();
  const html = renderToStaticMarkup(createElement(OverviewBody, { match, onRefresh: vi.fn(), refreshing: false }));
  expect(html).toContain(c.overview.teams[0].name);
  expect(html).toContain(c.overview.teams[0].starting_players[0].name);
  expect(html).toContain("reported starting lineup"); expect(html).toContain("may be outdated or inconsistent");
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Take control unavailable/);
  expect(html).toContain("Reported 63&#x27;"); expect(html).toContain("Provider snapshot is stale");
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("rejects duplicate players, mismatched identities and malformed reported scores", async () => {
  const c = context(); c.overview.teams[0].starting_players[1] = c.overview.teams[0].starting_players[0];
  expect(() => decodeContext(c)).toThrow();
  const bad = context(); bad.overview.score = [1.5, 0]; expect(() => decodeContext(bad)).toThrow();
  const other = context(); other.match_id = "m_Other1";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(other))));
  await expect(coreMatches.get(matchKey("live", "m_Ab1234"))).rejects.toThrow();
});
it("retains a clear error when an older backend provides no display facts", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ...context(), overview: null }))));
  await expect(coreMatches.get(matchKey("live", "m_Ab1234"))).rejects.toMatchObject({ code: "MATCH_CONTEXT_INCONSISTENT" });
});

it.each([true, false])("renders all provider statistics for ineligible and eligible live games (rejected=%s)", async (rejected) => {
  const base = context();
  const c = { ...base, eligible: !rejected, provider_stale: rejected,
    checkpoint: rejected ? null : { ...fixtures.context.checkpoint, source_type: "live", provider_match_id: "m_Ab1234" },
    reported_stats: fixtures.reported_stats };
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(c))));
  const match = await coreMatches.get(matchKey("live", "m_Ab1234"));
  expect(match.stats).toEqual(fixtures.reported_stats);
  const html = renderToStaticMarkup(createElement(OverviewBody, { match, onRefresh: vi.fn(), refreshing: false }));
  expect(html).toContain("58%"); expect(html).toContain("42%");
  expect(html).toContain("0.64"); expect(html).toContain("1.92");
  expect(html).toContain("Reported match statistics"); expect(html).toContain("not a simulation prediction");
});

it("rejects invalid display-stat contracts and retains a valid one-sided zero", async () => {
  for (const bad of [-1, 101, "58", true]) {
    const c = { ...context(), reported_stats: structuredClone(fixtures.reported_stats) };
    Object.assign(c.reported_stats.possession, { home: bad });
    expect(() => decodeContext(c)).toThrow();
  }
  const c = { ...context(), reported_stats: structuredClone(fixtures.reported_stats) };
  Object.assign(c.reported_stats.shots_on_target, { home: 0, away: null });
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(c))));
  expect((await coreMatches.get(matchKey("live", "m_Ab1234"))).stats.shots_on_target).toEqual({ home: 0, away: null });
});
