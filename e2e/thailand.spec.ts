import { expect, type Page, test } from "@playwright/test";
import history from "../src/regions/thailand/history.json" with { type: "json" };

const QUIET = "http://localhost:5211";
const STRONG = "http://localhost:5212";
const DOWN = "http://localhost:5213";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("shows what the Thai service and USGS list, in Thai time", async ({ page }) => {
  await page.goto(`${QUIET}/th`);
  await expect(page).toHaveTitle("Thailand earthquakes");
  await expect(h1(page)).toHaveText(/^Magnitude 2\.1, /);
  await expect(page.getByText(/^The latest earthquake was 3 hours ago, .+ Thailand time\.$/)).toBeVisible();
  await expect(page.getByText(/Checked with USGS and the Thai service/)).toBeVisible();
  // Both list this one. The words are from USGS.
  await expect(page.getByText("12 km north of Pai").first()).toBeVisible();
  await expect(page.getByText("Some weak earthquakes are missing")).toHaveCount(0);
});

test("stays in Thailand, in English", async ({ page }) => {
  await page.goto(`${QUIET}/th`);
  await expect(page.locator('a[hreflang="my"], a[href="/notifications"]')).toHaveCount(0);
  for (const name of ["History", "Near me", "Now"]) {
    await page.getByRole("link", { name, exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`^${QUIET}/th(/history|/near)?$`));
    await expect(page.getByRole("banner").getByText("Thailand earthquakes")).toBeVisible();
  }
});

test("has no Thai until it is switched on", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_THAI === "on", "Thai is switched on");
  await page.goto(`${QUIET}/th`);
  await expect(page.locator('a[lang="th"], link[hreflang="th"]')).toHaveCount(0);
  expect((await page.request.get(`${QUIET}/thai`)).status()).toBe(404);
});

test("opens an earthquake that only the Thai service lists", async ({ page }) => {
  await page.goto(`${QUIET}/th`);
  await page.getByRole("link", { name: "Open this earthquake" }).first().click();
  await expect(page).toHaveURL(/\/th\/earthquake\/tmd\d{14}$/);
  await expect(page.getByText(/Only the Thai service lists it/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Latest at the Thai service (in Thai)" })).toBeVisible();
  await expect(page.locator('a[href*="usgs.gov"]')).toHaveCount(0);
});

test("remembers a town for Thailand only", async ({ page }) => {
  await page.goto(`${QUIET}/th/near`);
  await page.getByLabel("Town").fill("pai");
  await page.getByRole("option", { name: "Pai", exact: true }).click();
  await expect(h1(page)).toHaveText(/near Pai/);
  await page.goto(`${QUIET}/near`);
  await expect(h1(page)).toHaveText("How close was it?");
});

test("says since when weak ones are missing", async ({ page }) => {
  test.skip(Date.now() / 1000 - history.savedAt < 3600, "The saved list is new, so nothing is missing yet");
  await page.goto(`${STRONG}/th`);
  await expect(page.getByText("Some weak earthquakes are missing")).toBeVisible();
  await expect(page.getByText(/Some that only the Thai service lists are missing since/)).toBeVisible();
});

test("shows the saved list when nobody answers", async ({ page }) => {
  await page.goto(`${DOWN}/th/history`);
  await expect(h1(page)).toHaveText(/^\d{3} earthquakes since 1900$/);
  await expect(page.getByText(/USGS cannot be reached/)).toBeVisible();
});
