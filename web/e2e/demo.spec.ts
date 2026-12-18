import { expect, test } from "@playwright/test";

// The visualiser runs push_swap compiled to WebAssembly and replays its moves.
// The C output must sort every size, report errors like the native build, and
// a share link must replay the same input.

type PS = { runC(a: string[]): { ops: string[]; error: string; code: number }; ops: string[]; step: number; seek(n: number): void };

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  (page as unknown as { errors: string[] }).errors = errors;
});
test.afterEach(async ({ page }) => { expect((page as unknown as { errors: string[] }).errors).toEqual([]); });

const open = async (page: import("@playwright/test").Page, hash = "") => {
  await page.goto(`demo/${hash}`);
  await expect(page.locator("body")).toHaveAttribute("data-ready", "true");
};

test("the C build sorts 5, 10, 100 and 500 numbers and the replay ends sorted", async ({ page }) => {
  await open(page);
  for (const n of ["5", "10", "100", "500"]) {
    await page.selectOption("#size", n);
    const total = await page.evaluate(() => { const ps = (globalThis as unknown as { pushswap: PS }).pushswap; ps.seek(1e9); return ps.ops.length; });
    await expect(page.locator("[data-stat]")).toHaveAttribute("data-sorted", "true");
    if (n === "100") expect(total).toBeLessThanOrEqual(1100);
    if (n === "500") expect(total).toBeLessThanOrEqual(7000);
  }
});

test("bad input shows the C program's error", async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => (globalThis as unknown as { pushswap: PS }).pushswap.runC(["1", "2", "2"]));
  expect(r).toEqual({ ops: [], error: "Error", code: 1 });
  await page.fill("#nums", "3 3");
  await page.click("form#own button");
  await expect(page.locator("[data-error]")).toContainText("Error");
});

test("own numbers and the share link replay the same moves @mobile", async ({ page }) => {
  await open(page);
  await page.fill("#nums", "4 -2 9 0 7");
  await page.click("form#own button");
  await expect(page).toHaveURL(/#nums=4,-2,9,0,7$/);
  const ops = await page.evaluate(() => (globalThis as unknown as { pushswap: PS }).pushswap.ops.join(" "));
  expect(ops.length).toBeGreaterThan(0);
  await page.goto("about:blank");
  await open(page, "#nums=4,-2,9,0,7");
  expect(await page.evaluate(() => (globalThis as unknown as { pushswap: PS }).pushswap.ops.join(" "))).toBe(ops);
  await page.evaluate(() => (globalThis as unknown as { pushswap: PS }).pushswap.seek(1e9));
  await expect(page.locator("[data-stat]")).toContainText("sorted ✓");
});

test("step, back and scrub move one at a time", async ({ page }) => {
  await open(page, "#n=10&seed=3");
  await page.click("[data-play]"); // pause if autoplaying
  if ((await page.locator("[data-play]").getAttribute("aria-pressed")) === "true") await page.click("[data-play]");
  await page.locator("#scrub").fill("0");
  await page.click("[data-step]");
  await page.click("[data-step]");
  await page.click("[data-back]");
  expect(await page.evaluate(() => (globalThis as unknown as { pushswap: PS }).pushswap.step)).toBe(1);
  await expect(page.locator("[data-stat]")).toContainText(/^1 \//);
});

test("serves its version and the canvas fits the phone @mobile", async ({ page, request }) => {
  await open(page);
  const v = await (await request.get("demo/version.json")).json();
  expect(v.sha).toMatch(/^[0-9a-f]{7,40}|unknown$/);
  if (process.env.EXPECT_SHA) expect(v.sha).toBe(process.env.EXPECT_SHA);
  await expect(page.locator("[data-version]")).toHaveText(v.version);
  const box = await page.locator("canvas").boundingBox();
  const vw = page.viewportSize()!.width;
  expect(box!.width).toBeLessThanOrEqual(vw);
  expect(box!.height).toBeGreaterThan(200);
});

// iOS Safari zooms into a focused field whose font is under 16px and leaves the
// page zoomed and shifted sideways. Every field must be at least 16px on phones.
test("form fields are 16px or larger, so iOS does not zoom on focus @mobile", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phones only");
  await page.goto("demo/");
  const small = await page.locator("input:not([type=range]):not([type=checkbox]), select, textarea").evaluateAll((els) =>
    els.filter((e) => (e as HTMLElement).offsetParent !== null || e.id === "line")
      .map((e) => [e.id || e.tagName, parseFloat(getComputedStyle(e).fontSize)] as const)
      .filter(([, px]) => px < 16));
  expect(small).toEqual([]);
});
