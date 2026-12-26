import { expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211/";
const STRONG = "http://localhost:5212/";
const DOWN = "http://localhost:5213/";

const list = (page: Page, name: RegExp) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name }) })
    .last();
const pressed = (page: Page) => page.locator('button[aria-pressed="true"]');
const markAt = (page: Page) => page.getByTestId("axis-mark").locator("circle").first().getAttribute("cy");

test("answers what, where and when, and then how far", async ({ page }) => {
  await page.goto(QUIET);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Magnitude 4.4, 16 km south of Nyaungdon");
  await expect(page.getByText(/The latest earthquake was 2 days ago/)).toBeVisible();
  await expect(page.getByText(/Checked with USGS/)).toBeVisible();
  await expect(page.getByText(/km from/)).toHaveCount(0);

  await page.getByLabel("Your city").selectOption("Yangon");
  await expect(page.getByText("60 km from Yangon", { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your city")).toHaveValue("Yangon");
});

test("marks a selected earthquake everywhere", async ({ page }) => {
  await page.goto(QUIET);
  await expect(page.getByTestId("axis-mark")).toBeAttached();
  const before = await markAt(page);

  await list(page, /^Latest$/)
    .getByRole("button")
    .nth(1)
    .click();
  await expect(page.getByRole("heading", { name: "Magnitude 4.9, 40 km east of Wangjing, India" })).toBeVisible();
  await expect(pressed(page)).toHaveCount(1);
  expect(await markAt(page)).not.toBe(before);

  await page.getByRole("button", { name: "Later" }).click();
  await expect(page.getByRole("heading", { name: "The latest earthquake" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Later" })).toBeDisabled();
  expect(await markAt(page)).toBe(before);
});

test("selects a dot on both plots", async ({ page }) => {
  await page.goto(QUIET);
  const plots = [
    { name: /^Map of Myanmar/, mark: "axis-mark", circle: 0 },
    { name: /^Map of Myanmar/, mark: "axis-mark", circle: 1 },
    { name: /^Myanmar lying flat/, mark: "depth-mark", circle: 0 },
  ];
  for (const { name, mark, circle } of plots) {
    // The mark shows where the dot is. Then go back and select the dot itself.
    await list(page, /^Latest$/)
      .getByRole("button")
      .nth(1)
      .click();
    await expect(page.getByRole("heading", { name: "Magnitude 4.9, 40 km east of Wangjing, India" })).toBeVisible();
    const ring = page.getByTestId(mark).locator("circle").nth(circle);
    const position = { x: Number(await ring.getAttribute("cx")), y: Number(await ring.getAttribute("cy")) };
    await page.getByRole("button", { name: "Later" }).click();
    await expect(page.getByRole("heading", { name: "The latest earthquake" })).toBeVisible();

    await page.getByRole("img", { name }).click({ position });
    await expect(page.getByRole("heading", { name: "Magnitude 4.9, 40 km east of Wangjing, India" })).toBeVisible();
  }
});

test("starts with the right period and loads older earthquakes on demand", async ({ page, isMobile }) => {
  let requests = 0;
  page.on("request", (request) => (requests += request.url().endsWith("/history.json") ? 1 : 0));
  await page.goto(QUIET);
  await expect(
    page.getByRole("heading", { name: isMobile ? /in the last year$/ : /earthquakes in the last 10 years$/ }).first(),
  ).toBeVisible();
  expect(requests).toBe(0);

  await page.getByLabel("Since 1900").check();
  await expect(page.getByRole("heading", { name: /^3,\d{3} earthquakes since 1900$/ })).toBeVisible();
  await expect(
    list(page, /^Strongest since 1900$/)
      .getByRole("button")
      .first(),
  ).toContainText("23 May 1912");
  await page.getByLabel("1 year").check();
  await page.getByLabel("Since 1900").check();
  await expect(page.getByRole("heading", { name: /earthquakes since 1900$/ })).toBeVisible();
  expect(requests).toBe(1);
});

test("explains when older earthquakes cannot be loaded, and tries again", async ({ page }) => {
  await page.route("**/history.json", (route) => route.abort());
  await page.goto(QUIET);
  // Not check(), because the choice goes back as soon as loading fails.
  await page.getByLabel("Since 1900").click();
  await expect(page.getByText("The earthquakes since 1900 could not be loaded")).toBeVisible();
  await expect(page.getByLabel("Since 1900")).not.toBeChecked();

  await page.unroute("**/history.json");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: /earthquakes since 1900$/ })).toBeVisible();
  await expect(page.getByText("could not be loaded")).toHaveCount(0);
});

test("a strong earthquake turns the top red", async ({ page }) => {
  await page.goto(STRONG);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Magnitude 7.7 near Mandalay");
  await expect(page.getByText(/More earthquakes can follow/)).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgb(179, 38, 58)");
});

test("without USGS it shows saved earthquakes and says so", async ({ page }) => {
  await page.goto(DOWN);
  await expect(page.getByText("Live data is not available")).toBeVisible();
  await expect(page.getByText(/Checked with USGS/)).toHaveCount(0);
  await expect(list(page, /^Latest$/).getByRole("button")).toHaveCount(6);
});

test("fits the screen and has no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto(QUIET, { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
