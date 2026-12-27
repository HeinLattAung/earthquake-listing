import { expect, test } from "@playwright/test";

const QUIET = "http://localhost:5211/";
const STRONG = "http://localhost:5212/";
const DOWN = "http://localhost:5213/";
const MANDALAY = "earthquake/us7000pn9s";

test("opens from the main screen, and going back finds the same view", async ({ page }) => {
  await page.goto(QUIET);
  await page.getByLabel("Since 1900").check();
  const strongest = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Strongest since 1900" }) });
  await strongest.last().getByRole("button").nth(1).click();
  const name = (await page
    .getByRole("heading", { name: /^Magnitude 7/ })
    .first()
    .textContent())!;
  await page.getByRole("link", { name: "Open this earthquake" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

  await page.goBack();
  await expect(page.getByLabel("Since 1900")).toBeChecked();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
});

test("tells where, how deep, how usual and what followed", async ({ page }) => {
  await page.goto(QUIET + MANDALAY);
  await expect(page).toHaveTitle("Magnitude 7.7 near Mandalay, Myanmar earthquakes");
  await expect(page.getByText(/28 March 2025 at 12:50 Myanmar time/)).toBeVisible();
  await expect(page.getByText(/At least \d+ earthquakes followed nearby, the strongest 6\.7/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /^At least \d+ followed in 30 days$/ })).toBeVisible();

  await page.getByLabel("Since 1900").check();
  await expect(page.getByRole("heading", { name: /^\d+ earthquakes here since 1900$/ })).toBeVisible();
  await page.getByLabel("Your city").selectOption("Yangon");
  await expect(page.getByRole("listitem").filter({ hasText: "Yangon (your city)" })).toContainText("580 km");
});

test("walks through what followed, on both plots, and opens it", async ({ page }) => {
  await page.goto(QUIET + MANDALAY);
  const depth = page.getByTestId("depth-mark").locator("circle");
  const before = await depth.getAttribute("cx");
  await expect(page.getByRole("button", { name: "Earlier" })).toBeDisabled();
  await page.getByRole("button", { name: "Later" }).click();
  await expect(page.getByRole("heading", { name: "This earthquake" })).toHaveCount(0);
  expect(await depth.getAttribute("cx")).not.toBe(before);

  await page.getByRole("link", { name: "Open this earthquake" }).click();
  await expect(page.getByText(/after a stronger one/)).toBeVisible();
  await page.getByRole("link", { name: "Magnitude 7.7 near Mandalay", exact: true }).click();
  await expect(page).toHaveURL(QUIET + MANDALAY);
});

test("copies the link, or opens the share menu on a phone", async ({ page, context, isMobile }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: QUIET.slice(0, -1) });
  await page.addInitScript(() => {
    navigator.share = async (data) => void Object.assign(window, { shared: data?.url });
  });
  await page.goto(`${QUIET}${MANDALAY}?from=elsewhere`);
  // A click before the page has its script does nothing.
  await expect(async () => {
    await page.getByRole("button", { name: "Share" }).click();
    if (isMobile) expect(await page.evaluate(() => (window as { shared?: string }).shared)).toBe(QUIET + MANDALAY);
    else await expect(page.getByText("Link copied")).toBeVisible({ timeout: 1000 });
  }).toPass();
  if (!isMobile) {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(QUIET + MANDALAY);
  }
});

test("has a preview image for chat apps", async ({ page, request }) => {
  await page.goto(QUIET + MANDALAY);
  const address = (await page.locator('meta[property="og:image"]').getAttribute("content"))!;
  const image = await request.get(QUIET + new URL(address).pathname.slice(1));
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
  expect((await image.body()).length).toBeLessThan(300_000);
});

test("follows an id that USGS replaced", async ({ page }) => {
  await page.goto(`${QUIET}earthquake/first_id`);
  await expect(page).toHaveURL(`${QUIET}earthquake/quiet_1`);
});

test("explains an unknown earthquake, and differently when USGS is down", async ({ page }) => {
  expect((await page.goto(`${QUIET}earthquake/nope1234`))!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This earthquake is not in the list");
  await page.goto(`${DOWN}earthquake/nope1234`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This earthquake cannot be shown now");
  await page.goto(DOWN + MANDALAY);
  await expect(page.getByText("Live data is not available")).toBeVisible();
});

test("a strong and recent one is red and asks for reports", async ({ page }) => {
  await page.goto(`${STRONG}earthquake/strong_1`);
  await expect(page.getByRole("banner")).toHaveCSS("background-color", "rgb(179, 38, 58)");
  await expect(page.getByRole("link", { name: "Tell USGS if you felt it" })).toBeVisible();
});

test("fits the screen and has no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  for (const path of [MANDALAY, "earthquake/quiet_2"]) {
    await page.goto(QUIET + path, { waitUntil: "networkidle" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
