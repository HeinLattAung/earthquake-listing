import { expect, type Page, test } from "@playwright/test";

const QUIET = "http://localhost:5211";
const ADDRESS = "https://fcm.googleapis.com/fcm/send/test";

/** A server and a browser that answer at once. The real server is never asked. */
async function pretend(page: Page, { checkedAgo = 30, answer = 204 } = {}) {
  const sent: { method: string; body: unknown }[] = [];
  const server = { answer };
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "PUT, DELETE",
    "Access-Control-Allow-Headers": "*",
  };
  await page.route("**/status", (route) =>
    route.fulfill({ headers, json: { checkedAt: Date.now() / 1000 - checkedAgo, publicKey: "BA" } }),
  );
  await page.route("**/subscription", (route) => {
    const request = route.request();
    if (request.method() !== "OPTIONS") sent.push({ method: request.method(), body: request.postDataJSON() });
    return route.fulfill({ status: server.answer, headers });
  });
  await page.addInitScript((endpoint) => {
    let permission = localStorage.getItem("test-permission") ?? "default";
    Object.defineProperty(Notification, "permission", { get: () => permission });
    Notification.requestPermission = async () => {
      permission = "granted";
      localStorage.setItem("test-permission", permission);
      return "granted";
    };
    const subscription = {
      endpoint,
      options: {},
      getKey: () => new Uint8Array([1, 2]).buffer,
      unsubscribe: async () => localStorage.removeItem("test-subscribed"),
    };
    PushManager.prototype.getSubscription = async () =>
      (localStorage.getItem("test-subscribed") ? subscription : null) as unknown as PushSubscription | null;
    PushManager.prototype.subscribe = async () => {
      localStorage.setItem("test-subscribed", "yes");
      return subscription as unknown as PushSubscription;
    };
  }, ADDRESS);
  return { sent, server };
}
const chooseTown = async (page: Page, name: string) => {
  await page.getByLabel("Town").fill(name);
  await page.getByRole("option", { name, exact: true }).click();
};

test("turns notifications on, changes them and turns them off", async ({ page }) => {
  const { sent, server } = await pretend(page);
  await page.goto(QUIET);
  await page.getByRole("link", { name: "Get notifications" }).click();
  await expect(page).toHaveURL(`${QUIET}/notifications`);
  await expect(page.getByRole("button", { name: "Turn on notifications" })).toHaveAttribute("aria-disabled", "true");
  await chooseTown(page, "Mandalay");
  await page.getByLabel("5 or more").check({ force: true });
  await page.getByRole("button", { name: "Turn on notifications" }).click();
  await expect(page.getByText("Magnitude 5 or more, within 100 km of Mandalay.")).toBeVisible();
  const mandalay = { region: "myanmar", town: "Mandalay", latitude: 21.96, longitude: 96.09 };
  const mine = { kind: "web", address: ADDRESS, ...mandalay, radius: 100, magnitude: 5, lang: "en" };
  expect(sent).toEqual([{ method: "PUT", body: { ...mine, p256dh: "AQI", auth: "AQI" } }]);

  // A visit is not a reason to write to the server.
  await page.reload();
  await expect(page.getByText("Notifications are on")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  expect(sent).toHaveLength(1);

  await page.getByLabel("All of Myanmar").check({ force: true });
  server.answer = 500;
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Notifications could not be changed")).toBeVisible();
  await expect(page.getByText("Magnitude 5 or more, within 100 km of Mandalay.")).toBeVisible();
  server.answer = 204;
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Magnitude 5 or more, anywhere in and around Myanmar.")).toBeVisible();

  // The messages follow the language.
  await page.getByRole("link", { name: "မြန်မာ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "my");
  await expect.poll(() => sent.at(-1)?.body).toMatchObject({ lang: "my", radius: 0 });
  await page.getByRole("button", { name: "ပိတ်ရန်" }).click();
  await expect(page.getByRole("button", { name: "အသိပေးချက်များ ဖွင့်ရန်" })).toBeVisible();
  expect(sent.at(-1)).toEqual({ method: "DELETE", body: { address: ADDRESS } });
});

test("works for every country, one at a time", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_THAI !== "on", "Thai is switched off");
  const { sent } = await pretend(page);
  await page.goto(`${QUIET}/thai/notifications`);
  await expect(page.getByRole("button", { name: "เปิดการแจ้งเตือน" })).toHaveAttribute("aria-disabled", "true");
  await page.getByLabel("เมืองหรืออำเภอ").fill("Chiang Rai");
  await page.getByRole("option", { name: "เชียงราย" }).first().click();
  await page.getByLabel("ทั่วประเทศไทย").check({ force: true });
  await page.getByRole("button", { name: "เปิดการแจ้งเตือน" }).click();
  await expect(page.getByText("เปิดการแจ้งเตือนอยู่")).toBeVisible();
  expect(sent.at(-1)!.body).toMatchObject({ region: "th", town: "Chiang Rai", radius: 0, lang: "th" });

  // A look at Japan changes nothing, not even the language of the messages.
  await page.goto(`${QUIET}/jp`);
  await page.getByRole("link", { name: "Get notifications" }).click();
  await expect(page).toHaveURL(`${QUIET}/jp/notifications`);
  await expect(page.getByText("They are for Chiang Rai.")).toBeVisible();
  expect(sent).toHaveLength(1);
  await chooseTown(page, "Sendai");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Magnitude 4 or more, within 100 km of Sendai.")).toBeVisible();
  expect(sent.at(-1)!.body).toMatchObject({ region: "jp", town: "Sendai", radius: 100, lang: "en" });
  // The same device, so the server replaces it.
  expect(sent.at(-1)!.body).toMatchObject({ address: ADDRESS });
});

test("gives the app what it needs for a country", async ({ request }) => {
  for (const id of ["jp", "th", "malaysia"]) {
    const response = await request.get(`${QUIET}/${id}/app.json`);
    expect(response.headers()["cache-control"]).toContain("s-maxage");
    const { region, borders, history } = await response.json();
    expect(region.id).toBe(id);
    expect(borders.country.length).toBeGreaterThan(0);
    expect(history.earthquakes.length).toBeGreaterThan(10);
  }
  // Part of the app already.
  expect((await request.get(`${QUIET}/app.json`)).status()).toBe(404);
});

test("says when the notifications are late", async ({ page }) => {
  await pretend(page, { checkedAgo: 3600 });
  await page.goto(`${QUIET}/notifications`);
  await expect(page.getByText("The notifications are late")).toBeVisible();
});

test("explains blocked notifications and the home screen of an iPhone", async ({ browser, page }) => {
  await page.route("**/status", (route) => route.abort());
  await page.addInitScript(() => Object.defineProperty(Notification, "permission", { value: "denied" }));
  await page.goto(`${QUIET}/notifications`);
  await expect(page.getByText("Notifications are blocked")).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn on notifications" })).toHaveCount(0);

  const iphone = await browser.newPage({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)" });
  await iphone.addInitScript(() => Reflect.deleteProperty(window, "PushManager"));
  await iphone.route("**/status", (route) => route.abort());
  await iphone.goto(`${QUIET}/my/notifications`);
  await expect(iphone.getByText("ပင်မမျက်နှာပြင်သို့ အရင်ထည့်ပါ")).toBeVisible();
  await iphone.close();
});

test("can be added to the home screen in both languages", async ({ page, request }) => {
  for (const [path, start] of [
    ["/", "/"],
    ["/my", "/my"],
  ]) {
    await page.goto(QUIET + path);
    // The icon of the tab, and the one that an iPhone puts on the home screen.
    for (const rel of ["icon", "apple-touch-icon"]) {
      const icon = await page.locator(`link[rel="${rel}"]`).getAttribute("href");
      expect((await request.get(new URL(icon!, QUIET).href)).ok()).toBe(true);
    }
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    const manifest = await (await request.get(new URL(href!, QUIET).href)).json();
    expect(manifest).toMatchObject({ start_url: start === "/" ? "/?start" : start, display: "standalone", id: "/" });
    for (const { src } of manifest.icons) expect((await request.get(QUIET + src)).ok()).toBe(true);
  }
  expect((await request.get(`${QUIET}/sw.js`)).headers()["content-type"]).toContain("javascript");
});
