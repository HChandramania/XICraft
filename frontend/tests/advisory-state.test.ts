/** Controlled hook lifecycle tests; these are not browser/hydration evidence. */
import type { ReactElement, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import fixture from "./fixtures/advisory-contracts.json";
import { GroundedAdvisoryCard } from "@/components/ai/grounded-advisory-card";
import { advisoryApi } from "@/lib/api/advisory";
import { ApiError } from "@/lib/api/client";
import type { Advisory, AdvisoryTarget } from "@/types/advisory";

const hooks = vi.hoisted(() => ({ cursor: 0, slots: [] as unknown[], effects: [] as (() => void)[], cleanups: [] as (() => void)[] }));
vi.mock("react", async (original) => ({
  ...await original<typeof import("react")>(),
  useState: (initial: unknown) => {
    const i = hooks.cursor++; if (!(i in hooks.slots)) hooks.slots[i] = initial;
    return [hooks.slots[i], (value: unknown) => { hooks.slots[i] = value; }];
  },
  useRef: (initial: unknown) => {
    const i = hooks.cursor++; if (!(i in hooks.slots)) hooks.slots[i] = { current: initial };
    return hooks.slots[i];
  },
  useEffect: (fn: () => (() => void) | void, deps: unknown[]) => {
    const i = hooks.cursor++; const prior = hooks.slots[i] as unknown[] | undefined;
    if (!prior || deps.some((v, n) => v !== prior[n])) {
      hooks.slots[i] = deps; hooks.effects.push(() => { const cleanup = fn(); if (cleanup) hooks.cleanups.push(cleanup); });
    }
  },
}));
const target: AdvisoryTarget = { analysis_type: "diagnosis", snapshot_id: "demo:S02", controlled_team_id: "Aster", simulation_id: null, key: "session-Aster" };
function render(stale = false, t = target) {
  const wrapper = GroundedAdvisoryCard({ target: t, stale, scope: "Frozen checkpoint; edits not assessed" });
  hooks.cursor = 0;
  const node = (wrapper.type as (props: unknown) => ReactNode)(wrapper.props);
  hooks.effects.splice(0).forEach((fn) => fn());
  return { node, key: wrapper.key };
}
function elements(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!node || typeof node !== "object" || !("props" in node)) return [];
  const e = node as ReactElement<Record<string, unknown>>;
  return [e, ...elements(e.props.children as ReactNode)];
}
function button(node: ReactNode) { return elements(node).find((e) => typeof e.props.onClick === "function")!; }
function text(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(text).join(" ");
  if (typeof node === "string") return node;
  if (node && typeof node === "object" && "props" in node) return text((node as ReactElement<{ children?: ReactNode }>).props.children);
  return "";
}
function dispose() { hooks.cleanups.splice(0).forEach((fn) => fn()); hooks.slots = []; hooks.effects = []; }
afterEach(() => { dispose(); vi.restoreAllMocks(); });

it("requires a manual click, shows loading, blocks double clicks and keeps response state separate", async () => {
  let resolve!: (v: Advisory) => void; const analyze = vi.spyOn(advisoryApi, "analyze").mockImplementation(() => new Promise((r) => { resolve = r; }));
  const initial = render(); expect(analyze).not.toHaveBeenCalled();
  const click = button(initial.node).props.onClick as () => Promise<void>; const pending = click(); await click();
  const loading = render(); expect(text(loading.node)).toContain("Analysis loading"); expect(button(loading.node).props.disabled).toBe(true); expect(analyze).toHaveBeenCalledTimes(1);
  const response = structuredClone(fixture.cases.disabled_Aster) as Advisory; const before = JSON.stringify(response);
  resolve(response); await pending; const done = render(); expect(button(done.node).props.disabled).toBe(false); expect(text(done.node)).toContain("Retry analysis"); expect(JSON.stringify(response)).toBe(before);
});
it("surfaces a safe error and supports a manual retry without automatic requests", async () => {
  const analyze = vi.spyOn(advisoryApi, "analyze").mockRejectedValue(new ApiError(410, "simulation_expired", "The simulation expired."));
  await (button(render().node).props.onClick as () => Promise<void>)(); const failed = render();
  expect(text(failed.node)).toContain("The simulation expired."); expect(text(failed.node)).toContain("Editing and simulation remain available"); expect(analyze).toHaveBeenCalledTimes(1);
  analyze.mockResolvedValue(structuredClone(fixture.cases.disabled_Aster) as Advisory);
  await (button(failed.node).props.onClick as () => Promise<void>)(); expect(analyze).toHaveBeenCalledTimes(2);
});
it("aborts and ignores a late old-session response when team, branch or checkpoint identity changes", async () => {
  let resolve!: (v: Advisory) => void; let signal: AbortSignal | undefined;
  vi.spyOn(advisoryApi, "analyze").mockImplementation((_t, s) => { signal = s; return new Promise((r) => { resolve = r; }); });
  const old = render(); const pending = (button(old.node).props.onClick as () => Promise<void>)();
  // React remounts the keyed session when any identity in target.key changes.
  dispose(); const next = render(false, { ...target, controlled_team_id: "Birch", key: "session-Birch" }); expect(next.key).not.toBe(old.key); expect(signal!.aborted).toBe(true);
  resolve(structuredClone(fixture.cases.disabled_Aster) as Advisory); await pending;
  expect(text(render(false, { ...target, key: "session-Birch" }).node)).toContain("Diagnose checkpoint");
});
it("retains checkpoint scope across draft edits and blocks new explanation requests while stale", async () => {
  const analyze = vi.spyOn(advisoryApi, "analyze").mockResolvedValue(structuredClone(fixture.cases.disabled_Aster) as Advisory);
  const before = render(); const edited = render(); expect(before.key).toBe(edited.key); expect(text(edited.node)).toContain("edits not assessed");
  const stale = render(true); expect(button(stale.node).props.disabled).toBe(true); await (button(stale.node).props.onClick as () => Promise<void>)(); expect(analyze).not.toHaveBeenCalled();
  expect(button(render(false).node).props.disabled).toBe(false);
});
