import { expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211/";
const DOWN = "http://localhost:5213/";
const title = (page: Page) => page.getByRole("heading", { level: 1 });
const rows = (page: Page) => page.getByRole("listitem").filter({ has: page.getByRole("link", { name: /^Magnitude/ }) });

test("filters together, and keeps them in the link", async ({ page }) => {
  await page.goto(`${QUIET}history`);
  await expect(title(page)).toHaveText(/^3,\d{3} earthquakes since 1900$/);
  // What is typed before the scripts have started is lost.
  await expect(async () => {
    await page.getByLabel("Near").fill("");
    await page.getByLabel("Near").fill("mandal");
    await page.getByRole("option", { name: "Mandalay" }).click({ timeout: 1000 });
  }).toPass();
  await page.getByLabel("From").selectOption("1950");
  await page.getByLabel("Magnitude").selectOption("5");
  await expect(title(page)).toHaveText(/^\d+ earthquakes of magnitude 5 or more within 100 km of Mandalay since 1950$/);
  await expect(page).toHaveURL(`${QUIET}history?near=Mandalay&from=1950&magnitude=5`);

  const sentence = (await title(page).textContent())!;
  await page.reload();
  await expect(title(page)).toHaveText(sentence);
  await expect(page.getByLabel("Near")).toHaveValue("Mandalay");
  await expect(rows(page)).toHaveCount(Number.parseInt(sentence));

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(`${QUIET}history`);
  await expect(title(page)).toHaveText(/^3,\d{3} earthquakes since 1900$/);
});

test("answers a link before any script has run", async ({ request }) => {
  const answer = await (await request.get(`${QUIET}history?magnitude=7&sort=strongest`)).text();
  expect(answer).toMatch(/<h1[^>]*>\d+ earthquakes of magnitude 7 or more since 1900<\/h1>/);
});

test("finds a town with the keyboard and by its old name", async ({ page }) => {
  await page.goto(`${QUIET}history`);
  const near = page.getByLabel("Near");
  // What is typed before the scripts have started is lost.
  await expect(async () => {
    await near.fill("");
    await near.fill("ma");
    await expect(near).toHaveAttribute("aria-expanded", "true", { timeout: 500 });
  }).toPass();
  await near.press("ArrowDown");
  await near.press("Enter");
  await expect(near).toHaveValue("Mandalay");
  await expect(near).toHaveAttribute("aria-expanded", "false");

  await near.fill("rangoon");
  await near.press("Enter");
  await expect(title(page)).toHaveText(/within 100 km of Yangon/);
  await near.fill("atlantis");
  await expect(page.getByText("No town with this name. Try a larger one nearby.")).toBeVisible();
  await near.press("Escape");
  await expect(near).toHaveValue("Yangon");
  await near.fill("");
  await expect(title(page)).toHaveText(/^3,\d{3} earthquakes since 1900$/);
});

test("keeps the years in order", async ({ page }) => {
  await page.goto(`${QUIET}history?from=1950&to=1960`);
  await page.getByLabel("From").selectOption("2000");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("2000");
  await expect(title(page)).toHaveText(/ in 2000$/);
});

test("shows more, and going back finds the same list", async ({ page }) => {
  await page.goto(`${QUIET}history`);
  await expect(rows(page)).toHaveCount(50);
  await page.getByText("Strongest", { exact: true }).click();
  await expect(rows(page).first()).toContainText("23 May 1912");
  await page.getByRole("button", { name: "Show 50 more" }).click();
  await expect(rows(page)).toHaveCount(100);

  const link = rows(page).nth(80).getByRole("link");
  await link.click();
  await expect(page).toHaveURL(/\/earthquake\//);
  await expect(page.getByText("Who felt it")).toBeVisible();
  // Going back while the page still loads can fail in Next.js: "Known faults" in docs/regions.md.
  await page.waitForLoadState("networkidle");
  await page.goBack();
  await expect(rows(page)).toHaveCount(100);
  await expect(link).toBeInViewport();
});

test("says so when nothing fits", async ({ page }) => {
  await page.goto(`${QUIET}history?near=Dawei&from=1905&to=1907`);
  await expect(title(page)).toHaveText("No earthquakes within 100 km of Dawei from 1905 to 1907");
  await expect(page.getByText("Nothing in the list fits these filters")).toBeVisible();
});

test("explains when the rest cannot be loaded, and tries again", async ({ page }) => {
  await page.route("**/history.json", (route) => route.abort());
  await page.goto(`${QUIET}history`);
  await expect(page.getByText("The earthquakes since 1900 could not be loaded")).toBeVisible();
  await expect(rows(page)).toHaveCount(50);
  await page.unroute("**/history.json");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Show 50 more" })).toBeVisible();
});

test("is linked from the other pages", async ({ page }) => {
  await page.goto(QUIET);
  await page.getByRole("link", { name: "Search all earthquakes since 1900" }).click();
  await expect(page).toHaveURL(`${QUIET}history`);
  await page.goto(`${QUIET}earthquake/us7000pn9s`);
  await page.getByRole("link", { name: /^All earthquakes near/ }).click();
  await expect(title(page)).toHaveText(/within 100 km of/);
});

test("works from the saved list when USGS is down", async ({ page }) => {
  await page.goto(`${DOWN}history`);
  await expect(page.getByText("Live data is not available")).toBeVisible();
  await expect(rows(page)).toHaveCount(50);
});

test("fits the screen and has no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.goto(`${QUIET}history?near=Mandalay`, { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
