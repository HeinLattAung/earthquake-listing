import { expect, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
const STRONG = "http://localhost:5212";
const DOWN = "http://localhost:5213";
const h1 = "h1";

// The site is still without Thai. Run them with NEXT_PUBLIC_THAI=on npm run test:browser
test.skip(process.env.NEXT_PUBLIC_THAI !== "on", "Thai is switched off");

test("says everything in Thai, with Thai years", async ({ page }) => {
  await page.goto(`${QUIET}/thai`);
  const quake = await page.getByRole("link", { name: "เปิดแผ่นดินไหวครั้งนี้" }).first().getAttribute("href");
  expect(quake).toMatch(/^\/thai\/earthquake\//);
  for (const url of [
    `${QUIET}/thai`,
    `${STRONG}/thai`,
    `${DOWN}/thai`,
    `${QUIET}/thai/near?near=Pai`,
    `${QUIET}/thai/history`,
    `${QUIET}/thai/history?near=Mae+Lao&from=1950&magnitude=4`,
    `${QUIET}/thai/earthquake/usb000qack`,
    QUIET + quake,
    `${QUIET}/thai/nothing`,
  ]) {
    await page.goto(url);
    await expect(page.locator("html")).toHaveAttribute("lang", "th");
    await expect(page.locator(h1)).toHaveText(/[ก-๙]/);
    const text = (await page.locator("body").innerText()).replace(/USGS|GeoNames|English/g, "");
    expect(text, url).not.toMatch(/\b(the|of|and|earthquakes?|km|magnitude|undefined|null)\b/i);
    expect(text, url).not.toMatch(/(?<![\d,.])(19|20)\d\d(?![\d,.])/);
  }
});

test("keeps the page and the filters when the language changes, and remembers it", async ({ page, context }) => {
  await page.goto(`${QUIET}/th/history?near=Pai&from=1990&to=2020`);
  const count = (await page.locator(h1).innerText()).match(/^\d+/)![0];
  await page.getByRole("link", { name: "ไทย" }).click();
  await expect(page).toHaveURL(`${QUIET}/thai/history?near=Pai&from=1990&to=2020`);
  await expect(page.locator(h1)).toContainText("จากปาย ตั้งแต่ปี\u00a02533 ถึง\u00a02563");
  await expect(page.locator(h1)).toContainText(`รวม ${count}`);
  // The address keeps the usual year, so a link works in both languages.
  await expect(page.getByLabel("ตั้งแต่ปี")).toHaveValue("1990");
  expect((await context.cookies()).find(({ name }) => name === "site")?.value).toBe("thai");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`${QUIET}/th/history?near=Pai&from=1990&to=2020`);
});

test("stays in Thai from page to page", async ({ page }) => {
  await page.goto(`${QUIET}/thai`);
  for (const name of ["ย้อนหลัง", "ใกล้ฉัน", "ล่าสุด"]) {
    await page.getByRole("link", { name, exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`^${QUIET}/thai(/history|/near)?$`));
  }
  expect((await page.request.get(`${QUIET}/thai/countries`)).status()).toBe(404);
  await page.getByRole("link", { name: "ประเทศ", exact: true }).click();
  await expect(page).toHaveURL(`${QUIET}/th/countries`);
});

test("finds a town by its Thai name", async ({ page }) => {
  await page.goto(`${QUIET}/thai/near`);
  await page.getByLabel("เมืองหรืออำเภอ").fill("แม่ลา");
  await page.getByRole("option", { name: "แม่ลาว", exact: true }).click();
  await expect(page).toHaveURL(/near=Mae(\+|%20)Lao/);
  await expect(page.locator(h1)).toContainText("จากแม่ลาว");
});

test("only brings the letters and the words of its own language", async ({ context }) => {
  const visit = async (path: string) => {
    const page = await context.newPage();
    const files: string[] = [];
    const scripts: Promise<string>[] = [];
    page.on("response", (response) => {
      files.push(response.url());
      if (response.url().includes(".js")) scripts.push(response.text());
    });
    await page.goto(QUIET + path, { waitUntil: "networkidle" });
    const code = (await Promise.all(scripts)).join("");
    return {
      fonts: files.filter((file) => /noto-sans/.test(file)).map((file) => /noto-sans-(\w+)/.exec(file)![1]),
      hasThai: /อาฟเตอร์ช็อก|กรมอุตุนิยมวิทยา/.test(code),
      hasBurmese: /ငလျင်များကို/.test(code),
    };
  };
  expect(await visit("/thai")).toEqual({ fonts: ["thai"], hasThai: true, hasBurmese: false });
  expect(await visit("/jp")).toEqual({ fonts: [], hasThai: false, hasBurmese: false });
  expect(await visit("/th")).toEqual({ fonts: [], hasThai: false, hasBurmese: false });
});

test("fits the smallest phones, also after a strong earthquake", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const url of [`${STRONG}/thai`, `${QUIET}/thai/history?near=Trakan+Phut+Phon`, `${QUIET}/thai/near?near=Pai`]) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("tells search engines about both languages, and has a picture to share", async ({ page, request }) => {
  await page.goto(`${QUIET}/thai/earthquake/usb000qack`);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/th\/earthquake\//);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/thai\/earthquake\/usb000qack$/);
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  const answer = await request.get(QUIET + new URL(image!).pathname);
  expect(answer.headers()["content-type"]).toBe("image/png");
  expect((await answer.body()).length).toBeGreaterThan(20_000);
});
