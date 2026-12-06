/** Opt-in real Chrome acceptance. Isolated test tooling; no runtime dependency.
 * Install playwright-core@1.65.2 under tmp/phase5e/browser-tools (see checklist).
 * All browser traffic is restricted to loopback. AI and acquisition must be off.
 */
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const origin = process.env.XICRAFT_BROWSER_ORIGIN ?? "http://127.0.0.1:3105";
const api = process.env.XICRAFT_BROWSER_API ?? "http://127.0.0.1:8105/api/v1";
for (const value of [origin, api]) assert(["127.0.0.1", "localhost"].includes(new URL(value).hostname), "Loopback only");
assert(process.env.XICRAFT_BROWSER_ACCEPTANCE === "offline" || process.argv.includes("--offline"), "Explicit offline browser acceptance required");
const status = await (await fetch(`${api}/ai/status`)).json();
assert.equal(status.availability, "disabled", "External AI must be disabled");
const live = await (await fetch(`${api}/matches/live`)).json();
assert.equal(live.provider_available, false, "Acquisition must be disabled");
for (const path of ["/images/hero-stadium.jpg", "/videos/hero.mp4"]) assert.equal((await fetch(origin + path)).status, 404, "Unverified media must not be served");
const output = join(root, "tmp/phase5e/browser"); await mkdir(output, { recursive: true });
const { chromium } = await import(pathToFileURL(join(root, "tmp/phase5e/browser-tools/node_modules/playwright-core/index.mjs")));
const browser = await chromium.launch({ channel: process.env.XICRAFT_BROWSER_CHANNEL ?? "chrome", headless: true });
const results = { at_utc: new Date().toISOString(), browser: browser.version(), playwright: "1.65.2", origin, api, external_provider_requests: 0, cases: [] };
const fallbackFixtures = JSON.parse(await readFile(join(root, "frontend/tests/fixtures/advisory-contracts.json"), "utf8"));
const selected = process.env.XICRAFT_BROWSER_CASE ?? process.argv.find((v) => v.startsWith("--case="))?.slice(7);

async function waitText(page, value) { await page.getByText(value, { exact: false }).filter({ visible: true }).first().waitFor(); }
async function ready(page) { await page.getByRole("button", { name: "Run simulation", exact: true }).waitFor(); await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => b.getClientRects().length && b.textContent.includes("Run simulation") && !b.disabled)); }
async function noOverflow(page, label) {
  const v = await page.evaluate(() => ({ width: innerWidth, document: document.documentElement.scrollWidth }));
  assert(v.document <= v.width + 1, `${label}: horizontal overflow ${JSON.stringify(v)}`);
  const clipped = await page.locator('section[aria-label="AI explanation"] p:visible, section[aria-label="AI briefing"] p:visible').evaluateAll((es) => es.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 50)));
  assert.deepEqual(clipped, [], `${label}: advisory text clipped inside its panel`);
}
function post(page, suffix) { return page.waitForResponse((r) => r.url() === `${api}${suffix}` && r.request().method() === "POST"); }
async function home(page) { await page.goto(origin); await page.getByRole("link", { name: "View match", exact: true }).first().waitFor(); }
async function enter(page, side = 0, index = 0, homeLoaded = false) {
  if (!homeLoaded) await home(page); await page.getByRole("link", { name: "View match", exact: true }).nth(index).click();
  await page.getByRole("radiogroup", { name: "Team to control" }).getByRole("radio").nth(side).click(); await page.getByRole("button", { name: /Take control/ }).click(); await ready(page);
}
async function slider(page, name, key) { const s = page.getByRole("slider", { name, exact: true }); await s.focus(); await s.press(key); await ready(page); }
async function simulate(page) {
  const response = post(page, "/simulations"); const start = performance.now();
  await page.getByRole("button", { name: "Run simulation", exact: true }).click();
  const r = await response; assert.equal(r.status(), 200); const wire = await r.json();
  const simulation_id = r.headers()["x-xicraft-simulation-id"]; assert.match(simulation_id, /^simulation-[a-f0-9]{64}$/);
  await page.getByRole("heading", { name: "Simulation results", exact: true }).waitFor();
  const table = page.getByRole("table", { name: "Outcome probabilities, original versus your tactics", exact: true });
  const rows = table.locator("tbody tr");
  for (const [i, branch] of [wire.baseline, wire.alternative].entries()) {
    assert.deepEqual((await rows.nth(i).locator("td").allTextContents()).slice(1), ["win", "draw", "loss"].map((k) => `${(branch.probabilities[k] * 100).toFixed(1)}%`));
  }
  for (const k of ["win", "draw", "loss"]) {
    const text = await page.getByText(`${k} change`, { exact: true }).filter({ visible: true }).locator("..").locator("dd").innerText();
    assert(text.endsWith(" pp")); const number = Number(text.replace(" pp", "").replace("−", "-").replace("±", ""));
    assert(Math.abs(number - wire.probability_delta_pp[k]) <= 0.051, "Displayed pp must match backend delta at display precision");
  }
  return { wire, simulation_id, url: page.url(), duration_ms: performance.now() - start };
}
async function explain(page, result) {
  const response = post(page, "/ai/explain"); await page.getByRole("button", { name: "Explain this result", exact: true }).click();
  const a = await (await response).json(); assert.equal(a.metadata.simulation_id, result.simulation_id); assert.equal(a.metadata.snapshot_id, result.wire.snapshot_id);
  assert.equal(a.metadata.response_source, "deterministic"); assert.equal(a.metadata.fallback_used, true); await waitText(page, "Deterministic model summary");
}
async function check(name, options, fn) {
  if (selected && selected !== name) return;
  const c = { name, viewport: options.viewport, status: "FAIL", observations: [], metrics: {}, network: [], console_errors: [], page_errors: [], failed_requests: [], http_errors: [], external_blocked: [] };
  const context = await browser.newContext({ ...options, reducedMotion: "reduce" });
  const allowed = [new URL(origin).origin, new URL(api).origin];
  await context.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (allowed.includes(u.origin)) return route.continue();
    c.external_blocked.push(u.origin + u.pathname); return route.abort("blockedbyclient");
  });
  const page = await context.newPage(); page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => c.page_errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") c.console_errors.push(m.text()); });
  page.on("requestfailed", (r) => c.failed_requests.push({ path: new URL(r.url()).pathname, error: r.failure()?.errorText }));
  page.on("response", (r) => { if (r.status() >= 400) c.http_errors.push({ path: new URL(r.url()).pathname, status: r.status() }); });
  page.on("requestfinished", (r) => {
    if (!r.url().startsWith(api)) return;
    const t = r.timing(); c.network.push({ method: r.method(), path: new URL(r.url()).pathname, duration_ms: t.responseEnd >= 0 ? t.responseEnd : null });
  });
  const started = performance.now();
  try { await fn(page, c); assert.deepEqual(c.page_errors, [], "No uncaught browser exceptions"); c.status = "PASS"; }
  catch (e) { c.error = e.message; await page.screenshot({ path: join(output, `${name}-failure.png`), fullPage: false }).catch(() => {}); }
  finally { c.duration_ms = performance.now() - started; results.cases.push(c); await context.close(); console.log(JSON.stringify({ name, status: c.status, error: c.error, duration_ms: c.duration_ms })); }
}

try {
  for (const [name, viewport, side] of [["desktop-journey", { width: 1440, height: 1000 }, 0], ["mobile-journey", { width: 360, height: 800 }, 1], ["tablet-journey", { width: 768, height: 1024 }, 0]]) {
    await check(name, { viewport, isMobile: name !== "desktop-journey", hasTouch: name !== "desktop-journey" }, async (page, c) => {
      const begin = performance.now(); await home(page); c.metrics.initial_discovery_ms = performance.now() - begin;
      assert.equal(await page.locator("video, img[src*='hero']").count(), 0);
      await page.screenshot({ path: join(output, `${name}-home.png`), fullPage: false });
      await enter(page, side, 0, true); c.metrics.fresh_browser_entry_to_validated_sandbox_ms = performance.now() - begin;
      await noOverflow(page, "sandbox"); assert.equal(await page.getByRole("button", { name: /shirt number unavailable/ }).count(), 11);
      const beforeAI = await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => /\/ai\/(diagnose|explain)$/.test(r.name)).length); assert.equal(beforeAI, 0);
      const diagnosis = post(page, "/ai/diagnose"); await page.getByRole("button", { name: "Diagnose checkpoint" }).click();
      const d = await (await diagnosis).json(); assert.equal(d.metadata.controlled_team_id, side ? "Birch" : "Aster"); assert.equal(d.metadata.snapshot_id, "demo:S02"); assert.equal(d.metadata.response_source, "deterministic");
      await waitText(page, "Deterministic model summary"); await noOverflow(page, "diagnosis");
      const original = await simulate(page); assert.deepEqual(original.wire.baseline, original.wire.alternative); c.metrics.original_simulation_ms = original.duration_ms;
      await explain(page, original); await noOverflow(page, "original explanation");
      await page.getByRole("link", { name: "Refine & rerun", exact: true }).click(); await ready(page);
      await slider(page, "Attacking width", "End"); await waitText(page, "Edited tactics are not assessed");
      const formation = page.getByRole("combobox", { name: "Formation", exact: true }); await formation.click();
      await page.getByRole("option", { name: "4-4-2", exact: true }).click(); await ready(page);
      assert.match(await formation.innerText(), /4-4-2/);
      const player = page.getByRole("button", { name: /Player 2,.*shirt number unavailable/ });
      if (name === "desktop-journey") await player.click(); else await player.tap();
      const action = page.getByRole("combobox", { name: "Player action", exact: true }); await action.click(); await page.getByRole("option", { name: "Support attack", exact: true }).click();
      await page.getByRole("button", { name: "Close player editor" }).click(); await ready(page);
      await page.screenshot({ path: join(output, `${name}-sandbox.png`), fullPage: false });
      const modified = await simulate(page); c.metrics.modified_simulation_ms = modified.duration_ms;
      assert.deepEqual(modified.wire.baseline, original.wire.baseline); assert.deepEqual(modified.wire.opposition_policy, original.wire.opposition_policy);
      assert.equal(modified.wire.alternative_plan.formation, "4-4-2"); assert.equal(modified.wire.alternative_plan.tactics.width, 1);
      assert(modified.wire.alternative_plan.instructions.some((i) => i.action === "support_attack"));
      for (const branch of [modified.wire.baseline, modified.wire.alternative]) assert(Math.abs(Object.values(branch.probabilities).reduce((a, b) => a + b, 0) - 1) < 1e-9);
      await explain(page, modified); await noOverflow(page, "modified explanation");
      await page.locator("details:visible > summary").filter({ hasText: "Analysis identity and provenance" }).click();
      await noOverflow(page, "expanded advisory provenance");
      await page.screenshot({ path: join(output, `${name}-results.png`), fullPage: false });
      assert.match(await page.locator("body").innerText(), /uncalibrated|Uncalibrated/);
      await page.getByRole("link", { name: "Refine & rerun", exact: true }).click(); await ready(page); await slider(page, "Tempo", "Home");
      await page.goto(modified.url); await waitText(page, "Earlier tactical configuration"); assert.equal(await page.getByRole("button", { name: "Explain this result" }).isDisabled(), true);
      await page.getByRole("button", { name: "Reset to original" }).click(); await ready(page); assert.match(await page.getByRole("combobox", { name: "Formation" }).innerText(), /4-3-3/);
      const reset = await simulate(page); assert.deepEqual(reset.wire.baseline, reset.wire.alternative);
      await enter(page, 1 - side, 1); assert.match(decodeURIComponent(page.url()), /S04/); assert.equal(await page.getByRole("button", { name: "Diagnose checkpoint" }).count(), 1);
      assert.equal(await page.getByText("Deterministic model summary", { exact: true }).filter({ visible: true }).count(), 0);
      await noOverflow(page, "new session");
      c.observations.push("Root -> match -> either team -> checkpoint diagnosis -> no-change comparison/explanation -> width, formation and player-action edits -> modified comparison/explanation -> stale labels -> reset -> other checkpoint/team, all actual HTTP.", "No bench substitutions exposed; original XI/current formation limitations visible.", "No automatic diagnosis/explain on entry or edits.");
    });
  }
  await check("keyboard", { viewport: { width: 1280, height: 900 } }, async (page, c) => {
    await home(page);
    async function tabTo(predicate, limit = 90) {
      for (let i = 0; i < limit; i++) { await page.keyboard.press("Tab"); const active = await page.evaluate(() => ({ text: document.activeElement?.textContent?.trim(), role: document.activeElement?.getAttribute("role"), label: document.activeElement?.getAttribute("aria-label") })); if (predicate(active)) return; }
      throw new Error("Keyboard tab target unreachable");
    }
    await tabTo((v) => v.text === "View match"); await page.keyboard.press("Enter"); await page.getByRole("radio").first().waitFor();
    await tabTo((v) => v.role === "radio"); await page.keyboard.press("Space"); await tabTo((v) => v.text?.startsWith("Take control")); await page.keyboard.press("Enter"); await ready(page);
    const width = page.getByRole("slider", { name: "Attacking width", exact: true }); await width.focus(); await page.keyboard.press("End"); assert.equal(await width.getAttribute("aria-valuenow"), "2"); await ready(page);
    const form = page.getByRole("combobox", { name: "Formation", exact: true }); await form.focus(); await page.keyboard.press("Enter"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); await ready(page);
    await page.getByRole("button", { name: /Player 2,.*shirt number unavailable/ }).focus(); await page.keyboard.press("Enter"); await page.getByRole("button", { name: "Close player editor" }).waitFor(); await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("button", { name: "Close player editor" }).count(), 0);
    const full = page.getByRole("button", { name: "Show pitch full screen" }); await full.focus(); await page.keyboard.press("Enter"); const dialog = page.getByRole("dialog", { name: "Pitch, full screen" }); await dialog.waitFor();
    const focusInside = await dialog.evaluate((e) => e.contains(document.activeElement)); assert.equal(focusInside, true, "Expanded pitch must receive focus");
    await dialog.getByRole("button", { name: /Player 2,.*shirt number unavailable/ }).focus(); await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Close player editor" }).waitFor(); await page.keyboard.press("Escape");
    assert.equal(await dialog.isVisible(), true, "Nested player editor Escape must leave pitch open");
    for (let i = 0; i < 30; i++) { await page.keyboard.press("Tab"); assert.equal(await dialog.evaluate((e) => e.contains(document.activeElement)), true, "Expanded pitch must contain keyboard focus"); }
    await page.keyboard.press("Escape"); await full.waitFor(); assert.equal(await full.evaluate((e) => e === document.activeElement), true, "Pitch close must restore focus");
    await page.getByRole("button", { name: "Methodology", exact: true }).focus(); await page.keyboard.press("Enter"); await page.getByRole("dialog").waitFor(); await page.keyboard.press("Escape");
    const focus = await page.getByRole("button", { name: "Run simulation" }).evaluate((e) => { e.focus(); const s = getComputedStyle(e); return { outline: s.outlineStyle, width: s.outlineWidth }; }); assert.notEqual(focus.outline, "none"); assert.notEqual(focus.width, "0px");
    const pending = post(page, "/simulations"); await page.keyboard.press("Enter"); assert.equal((await pending).status(), 200); await page.getByRole("heading", { name: "Simulation results" }).waitFor();
    c.observations.push("Keyboard navigation/team activation, formation dropdown, slider, player editor, modal Escape/focus, visible focus and simulation activation.");
  });
  await check("failures-and-isolation", { viewport: { width: 1440, height: 1000 } }, async (page, c) => {
    await page.route(`${api}/demo/scenarios`, (r) => r.abort("connectionrefused")); await page.goto(origin); await waitText(page, "Matches couldn't be loaded"); await page.unroute(`${api}/demo/scenarios`);
    await page.getByRole("button", { name: "Try again", exact: true }).click(); await page.getByRole("link", { name: "View match", exact: true }).first().waitFor();
    await enter(page); await slider(page, "Attacking width", "End");
    await page.route(`${api}/simulations`, (r) => r.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "simulation_busy", message: "Controlled simulation failure" } }) }));
    await page.getByRole("button", { name: "Run simulation" }).click(); await waitText(page, "Simulation failed"); assert.equal(await page.getByRole("slider", { name: "Attacking width", exact: true }).getAttribute("aria-valuenow"), "2");
    await page.unroute(`${api}/simulations`);
    await page.route(`${api}/ai/diagnose`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
    await page.getByRole("button", { name: "Diagnose checkpoint" }).click(); await waitText(page, "Analysis unavailable"); await page.unroute(`${api}/ai/diagnose`);
    await page.getByRole("button", { name: "Retry analysis" }).click(); await waitText(page, "Deterministic model summary");
    const r = await simulate(page); await explain(page, r); await page.reload(); await page.getByRole("heading", { name: "Simulation results" }).waitFor();
    await page.getByRole("link", { name: "Refine & rerun", exact: true }).click(); await ready(page);
    let release; let requests = 0; const held = new Promise((r) => { release = r; });
    await page.route(`${api}/simulations`, async (route) => { requests++; await held; await route.continue().catch(() => {}); });
    await page.getByRole("button", { name: "Run simulation" }).click(); await page.keyboard.press("Enter"); assert.equal(await page.getByRole("combobox", { name: "Formation" }).isDisabled(), true); assert.equal(await page.getByRole("button", { name: "Reset", exact: true }).last().isDisabled(), true);
    await page.getByRole("link", { name: "Match overview", exact: true }).click(); release(); await page.unroute(`${api}/simulations`); await page.getByRole("radiogroup", { name: "Team to control" }).getByRole("radio").nth(1).click(); await page.getByRole("button", { name: /Take control/ }).click(); await page.waitForURL(/\/sandbox\//); await ready(page);
    assert.equal(requests, 1); assert.equal(await page.getByText("Deterministic model summary", { exact: true }).filter({ visible: true }).count(), 0); assert.match(decodeURIComponent(page.url()), /Birch/);
    c.observations.push("Controlled backend outage/retry, simulation503 preserves draft, malformed advice/error recovery, AI-independent numerical completion, reload recovery, duplicate simulation lock, disabled controls/reset during pending work, navigation cancellation and other-team isolation.");
  });
  await check("discovery-and-invalid-routes", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async (page, c) => {
    await home(page); await page.getByRole("tab", { name: "Live", exact: true }).click(); await waitText(page, "unavailable"); await noOverflow(page, "disabled live");
    if (await page.getByRole("tab", { name: "Historical", exact: true }).count()) {
    await page.getByRole("tab", { name: "Historical", exact: true }).click(); await waitText(page, "local-only");
    const inventory = await (await fetch(`${api}/matches/historical`)).json(); c.observations.push(`Installed local replay inventory: ${inventory.status}, count ${inventory.scenarios.length}; no packaging/reveal approval.`);
    if (inventory.scenarios.length) {
      await page.getByRole("link", { name: "View match", exact: true }).first().click(); await page.getByRole("radio").first().click(); await page.getByRole("button", { name: /Take control/ }).click(); await ready(page);
      const r = await simulate(page); assert.equal(r.wire.source_type, "historical"); await waitText(page, "actual result unavailable"); await explain(page, r);
    }
    } else {
      assert.equal(await page.getByRole("tab", { name: "Historical", exact: true }).count(), 0);
      c.observations.push("Historical navigation omitted by the Phase5F public scope; local replay implementation preserved in backend tests.");
    }
    await page.route(`${api}/demo/scenarios`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" })); await page.goto(origin); await waitText(page, "No matches right now"); await page.unroute(`${api}/demo/scenarios`);
    await page.goto(`${origin}/matches/not-a-match`); await waitText(page, "this match link is invalid");
    await page.goto(`${origin}/sandbox/not-a-session`); await waitText(page, "this sandbox link is invalid");
    await page.goto(`${origin}/results/result-not-present`); await waitText(page, "Comparison unavailable");
    c.observations.push("Disabled live mode, explicitly empty demo inventory, malformed match/session and unavailable local result. No mock substitution.");
  });
  await check("controlled-advisory-failures", { viewport: { width: 1280, height: 900 } }, async (page, c) => {
    await enter(page);
    for (const reason of ["timeout", "rate_limited", "provider_error", "malformed", "unsupported", "missing_credentials"]) {
      const value = fallbackFixtures.cases[`${reason}_Aster`]; assert.equal(value.metadata.response_source, "deterministic");
      await page.route(`${api}/ai/diagnose`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(value) }));
      await page.getByRole("button", { name: /Diagnose checkpoint|Retry analysis/ }).click(); await waitText(page, value.metadata.fallback_reason.replaceAll("_", " "));
      assert.equal(await page.getByText("Deterministic model summary", { exact: true }).filter({ visible: true }).count(), 1); assert.equal(await page.getByText(/Groq ·/).filter({ visible: true }).count(), 0);
      await page.unroute(`${api}/ai/diagnose`);
    }
    await ready(page); assert.equal(await page.getByRole("button", { name: "Run simulation" }).isEnabled(), true);
    c.observations.push("Six explicit offline FastAPI-generated fallback fixtures rendered through browser network interception; these are controlled responses, not real provider-failure calls.");
  });
  await check("lineup-and-pending-advisory", { viewport: { width: 1440, height: 1000 } }, async (page, c) => {
    await enter(page);
    await page.getByRole("button", { name: /Player 1,.*shirt number unavailable/ }).click();
    await page.getByRole("combobox", { name: "Swap position with" }).click(); await page.getByRole("option", { name: /Aster Player 2$/ }).click();
    await waitText(page, "Incompatible role assignment");
    await page.getByRole("button", { name: /Player 3,.*shirt number unavailable/ }).click();
    await page.getByRole("combobox", { name: "Swap position with" }).click(); await page.getByRole("option", { name: /Aster Player 4$/ }).click(); await ready(page);
    const result = await simulate(page);
    const before = result.wire.baseline_plan.assignments; const after = result.wire.alternative_plan.assignments;
    assert.notDeepEqual(after, before); assert.deepEqual(after.map((a) => a.player_id).sort(), before.map((a) => a.player_id).sort());
    await page.getByRole("link", { name: "Refine & rerun", exact: true }).click(); await ready(page); await slider(page, "Attacking width", "End");
    let release; let count = 0; const held = new Promise((r) => { release = r; });
    await page.route(`${api}/ai/diagnose`, async (route) => { count++; await held; await route.continue().catch(() => {}); });
    await page.getByRole("button", { name: "Diagnose checkpoint" }).click(); await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Reset", exact: true }).last().click(); await ready(page);
    assert.equal(await page.getByRole("slider", { name: "Attacking width", exact: true }).getAttribute("aria-valuenow"), "1");
    release(); await waitText(page, "Deterministic model summary"); await page.unroute(`${api}/ai/diagnose`); assert.equal(count, 1);
    await waitText(page, "This describes the original snapshot");
    let releaseOld; const oldHeld = new Promise((r) => { releaseOld = r; });
    await page.route(`${api}/ai/diagnose`, async (route) => { await oldHeld; await route.continue().catch(() => {}); });
    await page.getByRole("button", { name: "Retry analysis" }).click(); await page.getByRole("link", { name: "Match overview", exact: true }).click();
    releaseOld(); await page.unroute(`${api}/ai/diagnose`);
    await page.getByRole("radiogroup", { name: "Team to control" }).getByRole("radio").nth(1).click(); await page.getByRole("button", { name: /Take control/ }).click(); await page.waitForURL(/\/sandbox\//); await ready(page);
    assert.equal(await page.getByText("Deterministic model summary", { exact: true }).filter({ visible: true }).count(), 0);
    const diagnosis = post(page, "/ai/diagnose"); await page.getByRole("button", { name: "Diagnose checkpoint" }).click(); assert.equal((await (await diagnosis).json()).metadata.controlled_team_id, "Birch");
    c.observations.push("Ineligible GK/outfield swap rejected, eligible CB swap conserves eleven identities; rapid advisory guard; reset while checkpoint diagnosis pending preserves original scope; navigation abort/late response isolation and other-team diagnosis.");
  });
  await check("formation-extension", { viewport: { width: 1440, height: 1000 } }, async (page, c) => {
    await enter(page); await page.getByRole("combobox", { name: "Formation", exact: true }).click();
    await page.getByRole("option", { name: "3-4-2-1", exact: true }).click(); await ready(page);
    assert.equal(await page.getByRole("button", { name: /shirt number unavailable/ }).count(), 11);
    assert.equal(await page.getByRole("button", { name: /, AM \d+, shirt number unavailable/ }).count(), 2);
    for (const marker of await page.getByRole("button", { name: /, AM \d+, shirt number unavailable/ }).all()) assert.match(await marker.innerText(), /^AM\n/);
    await page.getByRole("radio", { name: "Original", exact: true }).click();
    assert.equal(await page.locator('section[aria-label="Pitch"]').getByText("GK", { exact: true }).count(), 1);
    await page.getByRole("radio", { name: "Your XI", exact: true }).click();
    await noOverflow(page, "3-4-2-1 pitch");
    await page.screenshot({ path: join(output, "formation-extension.png"), fullPage: false });
    const result = await simulate(page); assert.equal(result.wire.alternative_plan.formation, "3-4-2-1");
    assert.equal(result.wire.baseline_plan.formation, "4-3-3"); assert.equal(result.wire.opposition_policy.fixed_plan.formation, "4-3-3");
    await explain(page, result);
    c.observations.push("New 3-4-2-1 selected manually from actual catalogue, eleven players/two AMs rendered, legal simulation and trusted explanation; old original/opposition preserved.");
  });
  await check("live-extra-time-discovery", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async (page, c) => {
    const extra = { match_id: "fictional-extra", provider_match_id: "fictional-extra", competition: "Fictional league", home_team: { id: "home", name: "Aster" }, away_team: { id: "away", name: "Birch" }, score: [3, 2], status: "started", clock: { period: "ET2", minute: 92, added: 32, elapsed_seconds: 5554, display: "92+32'" } };
    const payload = process.env.XICRAFT_LIVE_CAPTURE_PATH ? JSON.parse(await readFile(process.env.XICRAFT_LIVE_CAPTURE_PATH, "utf8")) : { status: "LIVE_MATCHES_AVAILABLE", provider_available: true, partial: true, cache_stale: false, fixtures: [extra] };
    assert.equal(payload.fixtures[0].clock.period, "ET2"); assert.equal(payload.fixtures[0].clock.minute, 92);
    await page.route(`${api}/matches/live`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) }));
    await home(page); await page.getByRole("tab", { name: "Live", exact: true }).click(); await waitText(page, "Extra time is not supported");
    assert.equal(await page.getByText("Matches couldn't be loaded", { exact: true }).filter({ visible: true }).count(), 0);
    assert.equal(await page.getByRole("button", { name: "Unavailable", exact: true }).isDisabled(), true);
    assert.equal(await page.getByRole("link", { name: "View match", exact: true }).count(), 0);
    await noOverflow(page, "extra-time discovery"); await page.screenshot({ path: join(output, "live-extra-time-discovery.png"), fullPage: false });
    await page.unroute(`${api}/matches/live`);
    await page.route(`${api}/matches/live`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...payload, fixtures: [extra, { ...extra, match_id: "fictional-regulation", provider_match_id: "fictional-regulation", clock: { period: "2H", minute: 70 } }] }) }));
    await page.getByRole("button", { name: "Refresh matches" }).click(); await page.getByRole("link", { name: "View match", exact: true }).waitFor();
    assert.equal(await page.getByRole("article").count(), 2); assert.equal(await page.getByRole("link", { name: "View match", exact: true }).count(), 1);
    c.observations.push(process.env.XICRAFT_LIVE_CAPTURE_PATH ? "Exact previously captured backend response replayed locally; no live/provider acquisition." : "Authored ET2/minute92 regression fixture.", "Extra-time card remains unavailable, exact minute retained; regulation fixture in mixed inventory remains viewable. No simulation horizon/validation change.");
  });
  await check("stale-live-overview", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async (page, c) => {
    const fixtures = JSON.parse(await readFile(join(root, "frontend/tests/fixtures/core-contracts.json"), "utf8"));
    const teams = fixtures.context.checkpoint.teams.map((t) => ({ team_id: t.team_id, name: t.display_name, starting_players: t.players.map((p) => ({ player_id: p.player_id, name: p.display_name })) }));
    const body = { ...fixtures.context, match_id: "m_Ab1234", eligible: false, checkpoint: null, provider_stale: true,
      reported_stats: fixtures.reported_stats,
      eligibility_code: "MATCH_CONTEXT_INCONSISTENT", eligibility_reason: "Provider snapshot is stale or freshness is unknown",
      overview: { teams, score: [1, 0], minute: 63, clock_display: "63'" } };
    await page.route(`${api}/matches/live/m_Ab1234`, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
    await page.goto(`${origin}/matches/${encodeURIComponent(JSON.stringify(["live", "m_Ab1234"]))}`);
    await waitText(page, "Reported match details"); await waitText(page, teams[0].starting_players[0].name);
    assert.equal(await page.getByRole("button", { name: "Take control unavailable", exact: true }).isDisabled(), true);
    assert.equal(await page.getByText("Match couldn't be loaded", { exact: true }).count(), 0);
    await waitText(page, "Reported 63'"); await noOverflow(page, "stale live overview");
    await waitText(page, "58%"); await waitText(page, "42%"); await waitText(page, "0.64"); await waitText(page, "1.92");
    await page.getByRole("button", { name: "Refresh match", exact: true }).click(); await waitText(page, "Reported match details");
    assert.equal(c.network.some((r) => r.method === "POST"), false, "Read-only overview never creates snapshot, simulation or AI request");
    await page.screenshot({ path: join(output, "stale-live-overview.png"), fullPage: true });
    c.observations.push("Stale reported facts and confirmed starting names visible, warning retained, take control disabled, refresh remains read-only; no non-loopback calls.");
  });
  await check("snapshot-eligibility-changed", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async (page, c) => {
    const fixtures = JSON.parse(await readFile(join(root, "frontend/tests/fixtures/core-contracts.json"), "utf8"));
    const fresh = { ...fixtures.context, match_id: "m_Ab1234", checkpoint: { ...fixtures.context.checkpoint, source_type: "live", provider_match_id: "m_Ab1234" } };
    const teams = fresh.checkpoint.teams.map((t) => ({ team_id: t.team_id, name: t.display_name, starting_players: t.players.map((p) => ({ player_id: p.player_id, name: p.display_name })) }));
    let stale = false; let posts = 0; let reads = 0;
    await page.route(`${api}/matches/live/m_Ab1234`, (r) => {
      reads++;
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(stale ? { ...fresh, eligible: false, checkpoint: null, provider_stale: true,
        eligibility_code: "MATCH_CONTEXT_INCONSISTENT", eligibility_reason: "Provider snapshot is stale or freshness is unknown",
        overview: { teams, score: fresh.checkpoint.score, minute: fresh.checkpoint.minute, clock_display: "Reported checkpoint" } } : fresh) });
    });
    await page.route(`${api}/matches/live/m_Ab1234/snapshot`, (r) => {
      posts++; stale = true;
      return r.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ error: { code: "MATCH_CONTEXT_INCONSISTENT", message: "Provider snapshot is stale or freshness is unknown" } }) });
    });
    await page.goto(`${origin}/matches/${encodeURIComponent(JSON.stringify(["live", "m_Ab1234"]))}`);
    await page.getByRole("radiogroup", { name: "Team to control" }).getByRole("radio").first().click();
    await page.getByRole("button", { name: /Take control/, exact: false }).click();
    await waitText(page, "Match eligibility changed");
    assert.equal(posts, 1); assert.equal(reads, 1, "No automatic acquisition/retry after snapshot rejection");
    assert.equal(await page.getByRole("button", { name: /Take control/ }).isDisabled(), true);
    assert.equal(await page.getByRole("button", { name: "Retry", exact: true }).count(), 0);
    const radios = page.getByRole("radiogroup", { name: "Team to control" }).getByRole("radio");
    assert.equal(await radios.first().isDisabled(), true); assert.equal(await radios.last().isDisabled(), true);
    await noOverflow(page, "snapshot eligibility rejection");
    await page.getByRole("button", { name: "Refresh match", exact: true }).filter({ hasText: "Refresh match" }).click();
    await waitText(page, "Reported match details");
    assert.equal(await page.getByRole("button", { name: "Take control unavailable", exact: true }).isDisabled(), true);
    assert.equal(posts, 1); assert.equal(reads, 2);
    await page.screenshot({ path: join(output, "snapshot-eligibility-changed.png"), fullPage: false });
    c.observations.push("Fresh page becoming stale at snapshot POST disables control and team changes; explicit refresh opens read-only details, no repeated POST or automatic acquisition.");
  });
  await check("public-rate-limit", { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, async (page, c) => {
    await enter(page); await slider(page, "Attacking width", "ArrowRight");
    let posts = 0;
    await page.route(`${api}/simulations`, (r) => { posts++; return r.fulfill({ status: 429, contentType: "text/plain", body: "rate limit" }); });
    await page.getByRole("button", { name: "Run simulation", exact: true }).click(); await waitText(page, "Wait a minute before trying again");
    assert.equal(posts, 1); await ready(page); await noOverflow(page, "429 recovery");
    await page.unroute(`${api}/simulations`); const result = await simulate(page); await explain(page, result);
    c.observations.push("HTTP429 uses understandable cooldown message, preserves modified draft, no automatic retry; explicit later simulation/explanation succeeds.");
  });
} finally {
  await browser.close();
  await writeFile(join(output, selected ? `results-${selected}.json` : "results.json"), JSON.stringify(results, null, 2) + "\n");
}
if (results.cases.some((c) => c.status !== "PASS")) process.exitCode = 1;
