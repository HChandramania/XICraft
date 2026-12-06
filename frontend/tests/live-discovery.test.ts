import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { coreMatches } from "@/lib/api/core";
import { MatchCard } from "@/components/matches/match-card";

function row(id: string, period: string, minute: number) {
  return { match_id: id, provider_match_id: id, competition: "Fictional league", home_team: { id: "home", name: "Aster" }, away_team: { id: "away", name: "Birch" }, score: [3, 2], status: "started", clock: { period, minute, added: 32, elapsed_seconds: 5554, display: `${minute}+32'` } };
}
function service(fixtures: unknown[]) {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ status: "LIVE_MATCHES_AVAILABLE", provider_available: true, partial: true, cache_stale: false, retrieved_at_utc: "2026-12-06T15:25:54Z", fixtures }), { status: 200 }));
  vi.stubGlobal("fetch", fetch); return fetch;
}
afterEach(() => vi.unstubAllGlobals());
describe("reported discovery clock versus supported simulation horizon", () => {
  it("renders an extra-time fixture at minute92 as unavailable rather than rejecting the list or clamping its clock", async () => {
    const fetch = service([row("fixture-extra-time", "ET2", 92)]);
    const list = await coreMatches.list("live"); expect(list.state).toBe("ok"); expect(list.matches).toHaveLength(1);
    const match = list.matches[0]; expect(match.minute).toBe(92); expect(match.eligibility).toMatchObject({ eligible: false, unchecked: false, controllable_sides: [] });
    const html = renderToStaticMarkup(createElement(MatchCard, { match }));
    expect(html).toContain("92"); expect(html).toContain("Extra time is not supported"); expect(html).toContain("Unavailable"); expect(html).not.toContain("View match"); expect(html).not.toContain("Available to manage");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("keeps regulation fixtures selectable when another fixture is in extra time", async () => {
    service([row("extra", "ET2", 92), row("regulation", "2H", 70)]);
    const list = await coreMatches.list("live"); expect(list.matches).toHaveLength(2);
    expect(list.matches[0].eligibility.unchecked).toBe(false); expect(list.matches[1].eligibility).toMatchObject({ eligible: false, unchecked: true });
    expect(renderToStaticMarkup(createElement(MatchCard, { match: list.matches[1] }))).toContain("View match");
  });
  it.each([["ET1", 100], ["PEN", 120], ["2H", 92]])("does not offer an intervention for period%s minute%s", async (period, minute) => {
    service([row("unsupported", period as string, minute as number)]); const list = await coreMatches.list("live");
    expect(list.matches[0].minute).toBe(minute); expect(list.matches[0].eligibility.unchecked).toBe(false);
  });
  it("still rejects nonnumeric clock data instead of fabricating a minute", async () => {
    const invalid = { ...row("broken", "2H", 70), clock: { period: "2H", minute: "unknown" } }; service([invalid]);
    await expect(coreMatches.list("live")).rejects.toMatchObject({ code: "invalid_response" });
  });
});
