import { expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
const DOWN = "http://localhost:5213";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const YANGON = { latitude: 16.84, longitude: 96.17 };

test("finds the earthquakes near a town, and remembers it", async ({ page }) => {
  await page.goto(`${QUIET}/near`);
  await expect(h1(page)).toHaveText("How close was it?");
  await page.getByLabel("Town").fill("yang");
  await page.getByRole("option", { name: "Yangon" }).click();
  await expect(h1(page)).toHaveText(/^The latest earthquake near Yangon was \d+ km away$/);
  await expect(page).toHaveURL(`${QUIET}/near?near=Yangon`);
  await page.getByLabel("Nearest", { exact: true }).check({ force: true });
  await expect(page).toHaveURL(/sort=nearest/);
  await page.reload();
  await expect(page.getByLabel("Nearest", { exact: true })).toBeChecked();
  // Also "Your city" on the other pages.
  await page.goto(`${QUIET}/near`);
  await expect(h1(page)).toHaveText(/near Yangon/);
});

test("knows a small town on the other pages too", async ({ page }) => {
  await page.goto(`${QUIET}/near`);
  await page.getByLabel("Town").fill("kyaukse");
  await page.getByRole("option", { name: "Kyaukse" }).click();
  await expect(page).toHaveURL(/near=Kyaukse/);
  await page.goto(`${QUIET}/earthquake/us7000pn9s`);
  await expect(page.getByRole("listitem").filter({ hasText: "Kyaukse (your city)" })).toBeVisible();
});

test("uses the location without sending or saving it", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(YANGON);
  const sent: string[] = [];
  page.on("request", (request) => sent.push(request.url() + (request.postData() ?? "")));
  await page.goto(`${QUIET}/near`);
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(h1(page)).toHaveText(/^The latest earthquake near you was \d+ km away$/);
  await page.getByText("Since 1900", { exact: true }).click();
  await expect(page.getByRole("heading", { name: /since 1900$/ })).toBeVisible();
  expect(sent.filter((text) => /16\.84|96\.17/.test(text))).toEqual([]);
  expect(page.url()).not.toMatch(/16\.|96\./);
  const saved = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie);
  expect(saved).not.toMatch(/16\.84|96\.17/);
});

test("says when the location is far away, or refused", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 1.35, longitude: 103.82 });
  await page.goto(`${QUIET}/near`);
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText("You seem to be far from Myanmar")).toBeVisible();
  await context.clearPermissions();
  await page.reload();
  await page.getByRole("button", { name: "Use my location" }).click();
  await expect(page.getByText("Your location is not available")).toBeVisible();
});

test("works in Burmese and without USGS", async ({ page }) => {
  await page.goto(`${DOWN}/my/near?near=Mandalay&period=10y`);
  await expect(h1(page)).toContainText("မန္တလေးအနီး");
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/[0-9]/);
  expect(text).not.toMatch(/\b(the|of|earthquakes?|km|magnitude|undefined)\b/i);
});

for (const lang of ["", "/my"])
  test(`has a bar at the bottom of a phone that hides nothing, ${lang || "/"}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ["", "/near?near=Mawlamyinegyunn&period=all", "/history"]) {
      await page.goto(QUIET + lang + path);
      const bar = page.getByRole("navigation");
      await expect(bar).toHaveCount(1);
      await expect(bar.locator("[aria-current=page]")).toHaveCount(1);
      for (const link of await bar.getByRole("link").all()) {
        expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        expect(await link.evaluate((each) => each.scrollWidth - each.clientWidth)).toBeLessThanOrEqual(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
      const last = (await page.locator("footer a").boundingBox())!;
      expect(last.y + last.height).toBeLessThanOrEqual((await bar.boundingBox())!.y);
    }
  });
