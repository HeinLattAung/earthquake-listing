import { expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211/";

/** Opens a page whose scripts wait, as on a slow connection. The answer lets them come. */
async function openSlowly(page: Page, address: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\.js(\?|$)/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(address, { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return release;
}

test("keeps what was typed and chosen before the scripts came", async ({ page }) => {
  const release = await openSlowly(page, `${QUIET}history`);
  await page.getByLabel("From").selectOption("1950");
  await page.getByLabel("Magnitude").selectOption("5");
  await page.getByLabel("Near").pressSequentially("mandal");
  release();
  await page.getByRole("option", { name: "Mandalay" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^\d+ earthquakes of magnitude 5 or more within 100 km of Mandalay since 1950$/,
  );
});

test("keeps a town that was typed in full before the reader went on", async ({ page }) => {
  const release = await openSlowly(page, `${QUIET}history`);
  await page.getByLabel("Near").fill("Mandalay");
  await page.getByLabel("From").focus();
  release();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/ within 100 km of Mandalay since 1900$/);
  await expect(page.getByLabel("From")).toBeFocused();
});

test("follows a choice that was made before the scripts came", async ({ page }) => {
  const release = await openSlowly(page, QUIET);
  await page.getByLabel("Since 1900").check();
  release();
  await expect(page.getByRole("heading", { name: "Strongest since 1900" }).last()).toBeVisible();
  await expect(page.getByLabel("Since 1900")).toBeChecked();
});

test("does once what an impatient reader touched three times", async ({ page }) => {
  await page.goto(`${QUIET}earthquake/us7000pn9s`);
  const chosen = page.locator("h2.type-title");
  await expect(chosen).toHaveText("This earthquake");
  await page.getByRole("button", { name: "Later", exact: true }).click();
  await expect(chosen).not.toHaveText("This earthquake");
  const second = await chosen.textContent();

  const release = await openSlowly(page, `${QUIET}earthquake/us7000pn9s`);
  const later = page.getByRole("button", { name: "Later", exact: true });
  for (let i = 0; i < 3; i++) await later.click();
  await expect(chosen).toHaveText("This earthquake");
  release();
  await expect(chosen).toHaveText(second!);
});

test("clears the filters when asked before the scripts came", async ({ page }) => {
  const release = await openSlowly(page, `${QUIET}history?magnitude=5`);
  await page.getByRole("button", { name: "Clear filters" }).press("Enter");
  release();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^3,\d{3} earthquakes since 1900$/);
});

test("takes the filters to the other language", async ({ page }) => {
  await openSlowly(page, `${QUIET}history?magnitude=5`);
  await page.getByRole("banner").locator("a[lang=my]").first().click();
  await expect(page).toHaveURL(`${QUIET}my/history?magnitude=5`);
});

test("remembers a country that was chosen before the scripts came", async ({ page, context }) => {
  await openSlowly(page, `${QUIET}countries`);
  await page.getByRole("link", { name: /^Japan/ }).click();
  await expect(page).toHaveURL(`${QUIET}jp`);
  expect((await context.cookies()).find(({ name }) => name === "site")?.value).toBe("jp");
});
