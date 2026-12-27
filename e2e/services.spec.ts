import { expect, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
const STRONG = "http://localhost:5212";

const COUNTRIES = [
  {
    site: "jp",
    name: "Japan",
    magnitude: "2\\.3",
    id: /jma20260101000001$/,
    service: "the Japanese service",
    more: "Latest at the Japanese service",
    credit: /based on the list of the Japan Meteorological Agency/,
  },
  {
    site: "nz",
    name: "New Zealand",
    magnitude: "3\\.2",
    id: /2026p000001$/,
    service: "GeoNet",
    more: "More at GeoNet",
    credit: /GeoNet programme and its sponsors/,
  },
  {
    site: "id",
    name: "Indonesia",
    magnitude: "2\\.9",
    id: /bmkg\d{14}$/,
    service: "the Indonesian service",
    more: "Latest at the Indonesian service (in Indonesian)",
    credit: /Indonesian Agency for Meteorology/,
  },
];

for (const { site, name, magnitude, id, service, more, credit } of COUNTRIES) {
  test(`shows what ${service} lists, and its page`, async ({ page }) => {
    await page.goto(`${QUIET}/${site}`);
    await expect(page).toHaveTitle(`${name} earthquakes`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(new RegExp(`^Magnitude ${magnitude}`));
    await expect(page.getByText(`Checked with USGS and ${service}`)).toBeVisible();
    await expect(page.getByRole("contentinfo").getByText(credit)).toBeVisible();
    await expect(page.getByText("Some weak earthquakes are missing")).toHaveCount(0);

    await page.getByRole("link", { name: "Open this earthquake" }).first().click();
    await expect(page).toHaveURL(id);
    await expect(page.getByText(`Only ${service} lists it`)).toBeVisible();
    await expect(page.getByRole("link", { name: more, exact: true })).toBeVisible();
    await expect(page.locator('a[href*="usgs.gov"]')).toHaveCount(0);
  });
}

test("leads an old link to the page of USGS", async ({ page }) => {
  // Both list the one near Ishinomaki.
  await page.goto(`${QUIET}/jp/earthquake/jma20260101000002`);
  await expect(page).toHaveURL(/\/jp\/earthquake\/japan_1$/);
});

test("says that the service drops an earthquake after a while", async ({ page }) => {
  await page.goto(`${QUIET}/jp/earthquake/jma20251001000000`);
  await expect(page.getByText(/lists an earthquake for about 30 days/)).toBeVisible();
});

test("says when a service does not answer", async ({ page }) => {
  await page.goto(`${STRONG}/id`);
  await expect(page.getByText(/The Indonesian service does not answer now/)).toBeVisible();
});
