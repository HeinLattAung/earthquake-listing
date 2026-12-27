import { expect, test } from "@playwright/test";

const QUIET = "http://localhost:5211";

test("keeps the keyboard focus at both ends of the list", async ({ page }) => {
  await page.goto(`${QUIET}/earthquake/us7000pn9s`);
  const later = page.getByRole("button", { name: "Later", exact: true });
  const earlier = page.getByRole("button", { name: "Earlier", exact: true });
  await expect(earlier).toBeDisabled();
  await later.focus();
  await page.keyboard.press("Enter");
  await expect(earlier).toBeEnabled();
  await earlier.focus();
  await page.keyboard.press("Enter");
  await expect(earlier).toBeDisabled();
  await expect(earlier).toBeFocused();
});

test("moves the focus to the result when the filters are cleared", async ({ page }) => {
  await page.goto(`${QUIET}/history?magnitude=5`);
  // A key that is pressed before the scripts have started is lost.
  await expect(async () => {
    await page.getByRole("button", { name: "Clear filters" }).press("Enter", { timeout: 1000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused({ timeout: 1000 });
  }).toPass();
});

test("says when the older earthquakes have loaded", async ({ page }) => {
  await page.goto(QUIET);
  await page.getByLabel("Since 1900").click();
  await expect(page.getByRole("status").filter({ hasText: /^3,\d{3} earthquakes since 1900$/ })).toHaveCount(1);
});

for (const path of ["/", "/my"])
  test(`has a header on one line that does not move, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    // The page as it is before our letters arrive.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/*.woff2", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(QUIET + path, { waitUntil: "domcontentloaded" });
    const header = page.locator("header");
    const height = async () => (await header.boundingBox())!.height;
    const before = await height();
    expect(before).toBeLessThan(64);
    release();
    await page.evaluate(() => document.fonts.ready);
    expect(await height()).toBe(before);
    // The name of the site is not cut off.
    const name = header.getByRole("link").nth(1);
    expect(await name.evaluate((link) => link.scrollWidth - link.clientWidth)).toBeLessThanOrEqual(0);
  });

test("draws the Burmese language link with our own letters", async ({ page }) => {
  await page.goto(QUIET);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replaceAll('"', "")),
  );
  expect(loaded).toContain("Burmese Word");
  // The whole Burmese font is only for Burmese pages.
  expect(loaded).not.toContain("Noto Sans Myanmar");
});

test("shows the country before any script has run", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  for (const [path, name] of [
    ["", /^Map of Myanmar/],
    ["/id", /^Map of Indonesia/],
  ] as const) {
    await page.goto(QUIET + path);
    // The narrow and the wide one are both there, and one is hidden.
    const map = page.getByRole("img", { name }).locator("svg").filter({ visible: true });
    await expect(map).toHaveCount(1);
    expect((await map.boundingBox())!.height).toBeGreaterThan(path ? 100 : 300);
  }
  await page.close();
});
