import { expect, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
const STRONG = "http://localhost:5212";
const h1 = "h1";

test("says everything in Burmese, with Burmese digits", async ({ page }) => {
  for (const path of [
    "/my",
    "/my/near",
    "/my/history",
    "/my/notifications",
    "/my/earthquake/us7000pn9s",
    "/my/nothing",
  ]) {
    await page.goto(QUIET + path);
    await expect(page.locator("html")).toHaveAttribute("lang", "my");
    await expect(page.locator(h1)).toHaveText(/[က-႟]/);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[0-9]/);
    // Names of small towns abroad stay in Latin letters.
    expect(text).not.toMatch(/\b(the|of|earthquakes?|km|magnitude|undefined)\b/i);
  }
});

test("keeps the page and the filters when the language changes", async ({ page }) => {
  await page.goto(`${QUIET}/history?near=Mandalay&magnitude=5`);
  const count = (await page.locator(h1).innerText()).match(/^\d+/)![0];
  await page.getByRole("link", { name: "မြန်မာ" }).click();
  await expect(page).toHaveURL(`${QUIET}/my/history?near=Mandalay&magnitude=5`);
  await expect(page.locator(h1)).toContainText("မန္တလေးမှ");
  const burmese = [...count].map((digit) => "၀၁၂၃၄၅၆၇၈၉"[Number(digit)]).join("");
  await expect(page.locator(h1)).toContainText(burmese);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`${QUIET}/history?near=Mandalay&magnitude=5`);
});

test("stays in Burmese from page to page", async ({ page }) => {
  await page.goto(`${QUIET}/my`);
  await page.getByRole("link", { name: "ဤငလျင်ကို ဖွင့်ရန်" }).first().click();
  await expect(page).toHaveURL(/\/my\/earthquake\//);
  await page.getByRole("link", { name: "မှတ်တမ်း" }).click();
  await expect(page).toHaveURL(`${QUIET}/my/history`);
});

test("finds a town by its Burmese name", async ({ page }) => {
  await page.goto(`${QUIET}/my/history`);
  await page.getByLabel("မြို့အနီး").fill("မန္တ");
  await page.getByRole("option", { name: "မန္တလေး" }).click();
  await expect(page).toHaveURL(/near=Mandalay/);
  await expect(page.locator(h1)).toContainText("မန္တလေးမှ");
});

test("fits the smallest phones, also after a strong earthquake", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const url of [`${STRONG}/my`, `${QUIET}/my/history?near=Mawlamyinegyunn&magnitude=5`]) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("tells search engines and chat apps about both languages", async ({ page, request }) => {
  await page.goto(`${QUIET}/my/earthquake/us7000pn9s`);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
    "href",
    /\/earthquake\/us7000pn9s$/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/my\/earthquake\/us7000pn9s$/);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const answer = await request.get(QUIET + new URL(image!).pathname);
  expect(answer.headers()["content-type"]).toBe("image/png");
});

test("has one address for each page", async ({ request }) => {
  const answer = await request.get(`${QUIET}/en/history?near=Bago`, { maxRedirects: 0 });
  expect(answer.status()).toBe(308);
  expect(answer.headers().location).toContain("/history?near=Bago");
});
