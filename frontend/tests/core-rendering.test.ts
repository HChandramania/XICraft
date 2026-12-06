import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi, afterEach } from "vitest";
import fixtures from "./fixtures/core-contracts.json";
import { coreCatalogue, coreMatches, coreSnapshots, matchKey } from "@/lib/api/core";
import { LineupList, MatchOverview } from "@/components/matches/match-overview";
import { MatchCard } from "@/components/matches/match-card";
import { FootballPitch } from "@/components/tactics/football-pitch";
import { TeamTacticsPanel } from "@/components/tactics/team-tactics-panel";
import { TacticValidation } from "@/components/tactics/sandbox-panels";
import { ResultsView } from "@/components/results/results-view";

afterEach(() => vi.unstubAllGlobals());
function service() {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith("/catalog/tactics") ? fixtures.catalogue : fixtures.demos.S02), { status: 200 })));
}
describe("core component rendering with actual wire adapters", () => {
  it("renders the loading state before a match request settles", () => {
    const html = renderToStaticMarkup(createElement(MatchOverview, { id: matchKey("demo", "S02") }));
    expect(html).toContain("Loading match"); expect(html).not.toContain("Harbour City");
  });
  it("does not revive retained legacy mock results in backend mode", () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("window", { location: { href: "http://localhost:3000/results/old-mock-result" }, sessionStorage: { getItem: () => '{"model_version":"mock-engine"}' } });
    const html = renderToStaticMarkup(createElement(ResultsView, { resultId: "old-mock-result" }));
    expect(html).toContain("Loading results"); expect(html).not.toContain("mock-engine"); expect(fetch).not.toHaveBeenCalled();
  });
  it("renders backend checkpoint lineups with no null numbers or invented current shape", async () => {
    service(); const d = await coreMatches.get(matchKey("demo", "S02"));
    const html = renderToStaticMarkup(createElement(LineupList, { title: d.home.name, lineup: d.lineups.home, side: "home" }));
    expect(html).toContain("Aster Player"); expect(html).toContain("Current: unknown"); expect(html).toContain("Bench substitutes"); expect(html).not.toContain("null");
  });
  it("keeps unverified list eligibility viewable without claiming control availability", async () => {
    service(); const d = await coreMatches.get(matchKey("demo", "S02"));
    const html = renderToStaticMarkup(createElement(MatchCard, { match: { ...d, eligibility: { eligible: false, unchecked: true, controllable_sides: [], reason: "Eligibility checked on selection" } } }));
    expect(html).toContain("View match"); expect(html).toContain("Eligibility checked on selection"); expect(html).not.toContain("Available to manage");
  });
  it("renders the selected XI with role markers and a keyboard swap alternative", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "away"); const c = await coreCatalogue.get();
    const f = c.formations.find((f) => f.id === s.original_tactics.formation)!;
    const html = renderToStaticMarkup(createElement(FootballPitch, { catalogue: c, formation: f, draft: s.original_tactics, original: s.original_tactics, squad: s.squad, selectedSlot: null, changedPlayers: new Set<string>(), errorSlots: new Set<string>(), warningSlots: new Set<string>(), onSelect: () => {}, onSwap: () => {}, onInstruction: () => {} }));
    expect(html).toContain("Birch Player"); expect(html).toContain("shirt number unavailable"); expect(html).not.toContain("Aster Player"); expect((html.match(/data-player-marker/g) ?? [])).toHaveLength(11);
  });
  it("shows exact original non-discrete model control rather than an incorrect label", async () => {
    service(); const s = await coreSnapshots.create(matchKey("demo", "S02"), "home"); const c = await coreCatalogue.get();
    const d = { ...s.original_tactics, team: { ...s.original_tactics.team, tempo: "0.37" } };
    const html = renderToStaticMarkup(createElement(TeamTacticsPanel, { catalogue: c, draft: d, original: d, onChange: () => {}, onReset: () => {}, changed: false, errorFields: new Set<string>() }));
    expect(html).toContain("Original 0.37");
  });
  it("renders server warnings and actionable validation network failures", () => {
    const html = renderToStaticMarkup(createElement(TacticValidation, { validation: { valid: false, errors: [{ field: "alternative", code: "invalid_tactics", message: "Incompatible player role" }], warnings: [{ field: "", code: "backend_warning", message: "Uncalibrated hypothetical outputs" }], changes: [] }, validating: false, error: "Service unreachable; retry", resets: [], playerName: (id: string) => id, onDismissResets: () => {} }));
    expect(html).toContain("Service unreachable; retry"); expect(html).toContain("Incompatible player role"); expect(html).toContain("Uncalibrated hypothetical outputs");
  });
});
