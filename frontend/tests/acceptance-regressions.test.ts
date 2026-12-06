import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Slider } from "@/components/ui/primitives";
import { Hero } from "@/components/matches/hero";

it("labels the interactive slider thumb and exposes its football setting rather than only the container", () => {
  const html = renderToStaticMarkup(createElement(Slider, { min: 0, max: 2, value: [2], "aria-labelledby": "width-label", "aria-valuetext": "Wide" }));
  const thumb = html.match(/<[^>]*role="slider"[^>]*>/)?.[0];
  expect(thumb).toBeDefined(); expect(thumb).toContain('aria-labelledby="width-label"'); expect(thumb).toContain('aria-valuetext="Wide"');
});

it("renders the original code-based hero without unverified raster/video media or external requests", () => {
  const html = renderToStaticMarkup(createElement(Hero, { featured: null, featuredLoading: false, source: "demo", onPickSource: () => {}, search: "", onSearch: () => {} }));
  expect(html).toContain('viewBox="0 0 1200 760"'); expect(html).toContain("Take control");
  expect(html).not.toMatch(/<(img|video|source)\b/); expect(html).not.toContain("hero-stadium.jpg"); expect(html).not.toContain("hero.mp4");
});
