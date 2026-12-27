import { expect, type Page, test } from "@playwright/test";
import myanmar from "../src/regions/myanmar/land.json" with { type: "json" };
import thailand from "../src/regions/thailand/land.json" with { type: "json" };
import chile from "../src/regions/world/countries/cl.json" with { type: "json" };
import japan from "../src/regions/world/countries/jp.json" with { type: "json" };

const QUIET = "http://localhost:5211";
const DOWN = "http://localhost:5213";
/** USGS lists nothing there, and neither does the stand-in. */
const NONE = "by";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("shows any country with its own name, time and towns", async ({ page }) => {
  await page.goto(`${QUIET}/fj`);
  await expect(page).toHaveTitle("Fiji earthquakes");
  await expect(h1(page)).toHaveText(/^Magnitude 5\.6, .+Tubou/);
  await expect(page.getByText(/Fiji time\.$/).first()).toBeVisible();
  await expect(page.getByText(/^Checked with USGS less than/)).toBeVisible();
  await expect(page.locator('a[hreflang="my"], a[href="/notifications"]')).toHaveCount(0);
  for (const name of ["History", "Near me", "Now"]) {
    await page.getByRole("link", { name, exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`^${QUIET}/fj(/history|/near)?$`));
  }
});

test("a visitor gets the towns and the map of one country only", async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.url().includes(".js")) scripts.push(response.text().catch(() => ""));
  });
  await page.goto(`${QUIET}/jp`, { waitUntil: "networkidle" });
  const all = (await Promise.all(scripts)).join("");
  expect(all).toContain(japan.land.slice(0, 60));
  for (const land of [chile.land, myanmar.path, thailand.path]) expect(all).not.toContain(land.slice(0, 60));
});

test("draws a country on both sides of the date line", async ({ page }) => {
  await page.goto(`${QUIET}/fj`);
  await expect(h1(page)).toHaveText(/^Magnitude 5\.6, /);
  await page.getByRole("link", { name: "Open this earthquake" }).first().click();
  await expect(page).toHaveURL(/\/fj\/earthquake\/fiji_1$/);
  await expect(h1(page)).toBeVisible();
  // The coordinates are the usual ones, not 181.1.
  await expect(page.getByText(/181\.1/)).toHaveCount(0);
});

test("a country without earthquakes says so, and does not call it a problem", async ({ page }) => {
  await page.goto(`${QUIET}/${NONE}`);
  await expect(page.getByText(/^USGS lists no earthquake in or near .+ since 1900$/)).toBeVisible();
  for (const path of ["history", "near"]) {
    expect((await page.goto(`${QUIET}/${NONE}/${path}`))!.status()).toBe(200);
    await expect(h1(page)).toBeVisible();
  }
});

test("draws a new earthquake in the picture of a shared link", async ({ page }) => {
  const picture = async (id: string) =>
    (await page.request.get(`${QUIET}/jp/earthquake/${id}/opengraph-image/map`)).body();
  const [known, unknown] = [await picture("japan_1"), await picture("nothing_1")];
  expect(known.equals(unknown)).toBe(false);
  // Without the words "not found" and with the depth, it is the larger one.
  expect(known.length).toBeGreaterThan(unknown.length);
});

test("shows the saved list when USGS does not answer", async ({ page }) => {
  await page.goto(`${DOWN}/cl`);
  await expect(h1(page)).toHaveText(/^Magnitude/);
  await expect(page.getByText(/USGS cannot be reached/).first()).toBeVisible();
});

test("finds a country and opens it", async ({ page }) => {
  await page.goto(QUIET);
  await page.getByRole("contentinfo").getByRole("link", { name: "All countries" }).click();
  await expect(page).toHaveURL(`${QUIET}/countries`);
  await expect(page).toHaveTitle("All countries, Quakes by Country");
  await expect(page.getByRole("contentinfo").getByText("Quakes by Country", { exact: true })).toBeVisible();
  await expect(page.locator('[aria-current="true"]')).toContainText("Myanmar");
  await page.getByLabel("Country").fill("holland");
  await expect(page.getByRole("status").filter({ hasText: "1 country found" })).toHaveCount(1);
  await page.getByRole("link", { name: /Netherlands/ }).click();
  await expect(page).toHaveURL(`${QUIET}/nl`);
  await expect(page).toHaveTitle("Netherlands earthquakes");
  await page.goto(`${QUIET}/countries`);
  await page.getByLabel("Country").fill("atlantis");
  await expect(page.getByText("No country with this name")).toBeVisible();
});

test("keeps the addresses that were there", async ({ page }) => {
  await page.goto(`${QUIET}/mm/history`);
  await expect(page).toHaveURL(`${QUIET}/history`);
  await page.goto(`${QUIET}/my`);
  await expect(page.locator("html")).toHaveAttribute("lang", "my");
  await page.goto(`${QUIET}/malaysia`);
  await expect(page).toHaveTitle("Malaysia earthquakes");
  expect((await page.request.get(`${QUIET}/my/countries`)).status()).toBe(404);
  expect((await page.request.get(`${QUIET}/xx`)).status()).toBe(404);
});
