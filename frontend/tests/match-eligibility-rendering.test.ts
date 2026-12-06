import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { MatchOverview } from "@/components/matches/match-overview";

const query = vi.hoisted(() => ({ error: null as unknown }));
vi.mock("@/hooks/use-query", () => ({ useQuery: () => ({ status: "error", error: query.error, retry: vi.fn() }) }));

it.each(["UNSUPPORTED_PLAYER_COUNT", "MATCH_NOT_ELIGIBLE", "UNSUPPORTED_MATCH_PERIOD"])("explains permanent eligibility failure %s without a misleading retry", (code) => {
  query.error = new ApiError(422, code, "Checkpoint has 10 home and 11 away players.");
  const html = renderToStaticMarkup(createElement(MatchOverview, { id: "live-match" }));
  expect(html).toContain("This match can&#x27;t be managed");
  expect(html).toContain("10 home and 11 away");
  expect(html).toContain("Back to Match Centre");
  expect(html).not.toContain("Try again");
});

it("retains retry for a transient provider failure", () => {
  query.error = new ApiError(503, "PROVIDER_UNAVAILABLE", "Provider temporarily unavailable");
  const html = renderToStaticMarkup(createElement(MatchOverview, { id: "live-match" }));
  expect(html).toContain("Try again");
  expect(html).toContain("Provider temporarily unavailable");
});
