import { type Browser, expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
/** Vercel adds this to every request. */
const from = async (browser: Browser, country: string): Promise<Page> =>
  (await browser.newContext({ extraHTTPHeaders: { "x-vercel-ip-country": country } })).newPage();
const theSwitch = (page: Page) => page.getByRole("banner").getByRole("link", { name: "Country" });

test("opens the country of the visitor", async ({ browser }) => {
  for (const [country, path] of [
    ["JP", "/jp"],
    ["MY", "/malaysia"],
    ["MM", "/"],
    ["AQ", "/"],
  ] as const) {
    const page = await from(browser, country);
    await page.goto(QUIET);
    await expect(page).toHaveURL(QUIET + path);
  }
});

test("does not send the visitor on for good", async ({ request }) => {
  const answer = await request.get(QUIET, {
    headers: { "x-vercel-ip-country": "JP", "sec-fetch-dest": "document" },
    maxRedirects: 0,
  });
  expect(answer.status()).toBe(307);
  expect(answer.headers().location).toBe("/jp");
  expect(answer.headers()["cache-control"]).toContain("no-store");
});

test("remembers another country", async ({ browser }) => {
  const page = await from(browser, "JP");
  await page.goto(QUIET);
  await theSwitch(page).click();
  await expect(page).toHaveURL(`${QUIET}/jp/countries`);
  await page.getByLabel("Country", { exact: true }).fill("chile");
  await page.getByRole("link", { name: /^Chile/ }).click();
  await expect(page).toHaveURL(`${QUIET}/cl`);
  await page.goto(QUIET);
  await expect(page).toHaveURL(`${QUIET}/cl`);
});

test("lets somebody in another country stay with Myanmar, in their language", async ({ browser }) => {
  const page = await from(browser, "TH");
  await page.goto(QUIET);
  await expect(page).toHaveURL(`${QUIET}/th`);
  await theSwitch(page).click();
  await page.getByLabel("Country", { exact: true }).fill("burma");
  await page.getByRole("link", { name: /^Myanmar \d/ }).click();
  await expect(page).toHaveURL(`${QUIET}/`);
  await page.goto(QUIET);
  await expect(page).toHaveURL(`${QUIET}/`);
  await page.locator('a[hreflang="my"]').click();
  await expect(page).toHaveURL(`${QUIET}/my`);
  await page.goto(QUIET);
  await expect(page).toHaveURL(`${QUIET}/my`);
});

test("the language link of the country list leads to a page that exists", async ({ page }) => {
  await page.goto(`${QUIET}/countries`);
  await page.locator('a[hreflang="my"]').click();
  await expect(page).toHaveURL(`${QUIET}/my`);
  await expect(page.locator("html")).toHaveAttribute("lang", "my");
});

test("a link always shows the same page, whoever opens it", async ({ browser }) => {
  const page = await from(browser, "TH");
  await page.goto(`${QUIET}/history`);
  await expect(page).toHaveURL(`${QUIET}/history`);
  // The menu of Myanmar stays in Myanmar.
  await page.getByRole("link", { name: "Now", exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL(`${QUIET}/`);
  await expect(page).toHaveTitle("Myanmar earthquakes");
  await page.reload();
  await expect(page).toHaveTitle("Myanmar earthquakes");
  await page.goto(`${QUIET}/?period=1y`);
  await expect(page).toHaveTitle("Myanmar earthquakes");
});

test("the switch fits beside the longest name on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/my", "/vc", "/jp/history"]) {
    await page.goto(QUIET + path);
    const link = page.getByRole("banner").locator('a[href$="/countries"]');
    const box = (await link.boundingBox())!;
    const name = page.getByRole("banner").getByRole("link", { name: / earthquakes$|ငလျင်များ$/ });
    // Only very long names are shortened.
    if (path !== "/vc") expect(await name.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
