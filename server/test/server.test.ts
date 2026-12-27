import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { distanceToRingKm, isInRing, turnRing } from "../../src/core/geo.ts";
import type { Subscriber } from "../../src/data/alerts.ts";
import type { BordersFile } from "../../src/data/borders.ts";
import { countriesAt, regionOf } from "../src/countries.ts";
import server from "../src/index.ts";
import { messageAbout } from "../src/message.ts";
import { lookAtUsgs, tell } from "../src/watch.ts";
import { type FakeEnv, fakeBrowser, fakeEnv } from "./fakes.ts";

const NOW = Date.UTC(2027, 0, 5) / 1000;
type Quake = { id: string; magnitude: number; ago?: number; at?: [number, number]; place?: string };
const MANDALAY_PLACE = "10 km S of Mandalay, Burma (Myanmar)";
/** What USGS lists now. The place is close to Mandalay unless given. */
let quakes: Quake[] = [];
/** What the push services answer. */
let reply: (address: string) => Response = () => new Response(null, { status: 201 });
let delivered: { url: string; init: RequestInit }[] = [];

beforeEach(() => {
  vi.useFakeTimers({ now: NOW * 1000, toFake: ["Date"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  quakes = [];
  delivered = [];
  reply = () => new Response(null, { status: 201 });
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const url = String(input);
    if (url.includes("earthquake.usgs.gov")) {
      return Response.json({
        features: quakes.map(({ id, magnitude, ago = 600, at = [96.1, 21.9], place = MANDALAY_PLACE }) => ({
          id,
          properties: { mag: magnitude, time: (NOW - ago) * 1000, place },
          geometry: { coordinates: [...at, 10] },
        })),
      });
    }
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "pass", expires_in: 3600 });
    delivered.push({ url, init });
    return reply(url);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const context = {} as ExecutionContext;
const call = (env: FakeEnv, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  // The types allow a handler with fewer arguments than the real one gets.
  (server.fetch as (request: Request, env: FakeEnv, context: ExecutionContext) => Promise<Response>)(
    new Request(`https://server${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
    context,
  );
const put = (env: FakeEnv, body: unknown) => call(env, "PUT", "/subscription", body);
const MANDALAY = { region: "myanmar", town: "Mandalay", latitude: 21.96, longitude: 96.08 };
const YANGON = { region: "myanmar", town: "Yangon", latitude: 16.8, longitude: 96.15 };
const TOKYO = { region: "jp", town: "Tokyo", latitude: 35.69, longitude: 139.69 };
const person = async (name: string, choice: Partial<Subscriber> = {}) =>
  ({ ...(await fakeBrowser(name)), ...MANDALAY, radius: 100, magnitude: 4, lang: "en", ...choice }) as Subscriber;

/** Runs the queue until it is empty, and gives the names that got a message. */
async function work(env: FakeEnv) {
  delivered = [];
  while (env.tasks.length > 0) await tell(env, env.tasks.shift()!);
  return delivered.map(({ url }) => url.split("/").at(-1)!).toSorted();
}
const count = async (env: FakeEnv) =>
  (await env.DB.prepare("SELECT COUNT(*) AS n FROM subscribers").first<{ n: number }>())!.n;

it("tells only those who chose the place and the magnitude, once", async () => {
  const env = await fakeEnv();
  await put(env, await person("near"));
  await put(env, await person("strong-only", { magnitude: 5 }));
  await put(env, await person("yangon", { ...YANGON, radius: 200 }));
  await put(env, await person("everywhere", { ...YANGON, radius: 0, lang: "my" }));
  quakes = [{ id: "a", magnitude: 4.9 }];
  await lookAtUsgs(env, NOW);
  expect(await work(env)).toEqual(["everywhere", "near"]);
  await lookAtUsgs(env, NOW + 60);
  expect(await work(env)).toEqual([]);

  // USGS corrects it, under another name. Whoever knows it already is not told again.
  quakes = [{ id: "b", magnitude: 5.1, ago: 605 }];
  await lookAtUsgs(env, NOW + 120);
  expect(await work(env)).toEqual(["strong-only"]);
  await lookAtUsgs(env, NOW + 180);
  expect(await work(env)).toEqual([]);
  // Another earthquake in the same place is news.
  quakes = [{ id: "c", magnitude: 4.2, ago: 60 }, ...quakes];
  await lookAtUsgs(env, NOW + 240);
  expect(await work(env)).toEqual(["everywhere", "near"]);
});

it("does not tell old news, and tries again when USGS does not answer", async () => {
  const env = await fakeEnv();
  await put(env, await person("near"));
  quakes = [{ id: "old", magnitude: 6, ago: 4 * 3600 }];
  await lookAtUsgs(env, NOW);
  expect(env.tasks).toEqual([]);
  expect(await (await call(env, "GET", "/status")).json()).toEqual({ checkedAt: NOW, publicKey: env.VAPID_PUBLIC });
  const works = fetch;
  vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
  await expect(lookAtUsgs(env, NOW + 60)).rejects.toThrow("503");
  vi.stubGlobal("fetch", works);
  // The time of the last answer stays.
  expect(await (await call(env, "GET", "/status")).json()).toMatchObject({ checkedAt: NOW });
});

it("reaches everybody in small groups", async () => {
  const env = await fakeEnv();
  const { p256dh, auth } = await fakeBrowser("x");
  const insert = env.DB.prepare(
    "INSERT INTO subscribers (address, kind, p256dh, auth, region, town, latitude, longitude, radius, magnitude, lang) VALUES (?, 'web', ?, ?, 'myanmar', 'Mandalay', 21.96, 96.08, 50, 4, 'en')",
  );
  for (let i = 0; i < 205; i++) await insert.bind(`https://fcm.googleapis.com/fcm/send/${i}`, p256dh, auth).run();
  quakes = [{ id: "a", magnitude: 5 }];
  await lookAtUsgs(env, NOW);
  let most = 0;
  const reached: string[] = [];
  while (env.tasks.length > 0) {
    delivered = [];
    await tell(env, env.tasks.shift()!);
    most = Math.max(most, delivered.length);
    reached.push(...delivered.map(({ url }) => url));
  }
  expect(new Set(reached).size).toBe(205);
  expect(reached).toHaveLength(205);
  expect(most).toBeLessThanOrEqual(8);
});

it("forgets addresses that are gone, and tries the others again a few times", async () => {
  const env = await fakeEnv();
  for (const name of ["gone", "busy", "fine", "refused"]) await put(env, await person(name));
  reply = (url) =>
    new Response(null, {
      status: url.endsWith("gone") ? 410 : url.endsWith("busy") ? 503 : url.endsWith("refused") ? 403 : 201,
    });
  quakes = [{ id: "a", magnitude: 5 }];
  await lookAtUsgs(env, NOW);
  expect(await work(env)).toEqual(["busy", "busy", "busy", "fine", "gone", "refused", "refused", "refused"]);
  expect(env.delays.filter(Boolean).length).toBeGreaterThan(0);
  expect(await count(env)).toBe(3);
});

it("sends a first message, and keeps nobody it cannot reach", async () => {
  const env = await fakeEnv();
  const me = await person("me");
  expect((await put(env, me)).status).toBe(204);
  expect(delivered).toHaveLength(1);
  // A changed choice needs no message.
  expect((await put(env, { ...me, radius: 0 })).status).toBe(204);
  expect(delivered).toHaveLength(1);
  expect(await count(env)).toBe(1);
  expect((await call(env, "DELETE", "/subscription", { address: me.address })).status).toBe(204);
  expect(await count(env)).toBe(0);
  reply = () => new Response(null, { status: 403 });
  expect((await put(env, me)).status).toBe(502);
  expect(await count(env)).toBe(0);
});

it("refuses what our pages do not send", async () => {
  const env = await fakeEnv();
  const me = await person("me");
  for (const wrong of [
    { address: "https://example.com/push" },
    { address: "https://fcm.googleapis.com.example.com/x" },
    { address: "http://fcm.googleapis.com/x" },
    { region: "atlantis" },
    { region: "constructor" },
    { town: "" },
    { town: "x".repeat(200) },
    { latitude: 95 },
    { longitude: "96" },
    { radius: 5000 },
    { magnitude: 1 },
    { lang: "xx" },
    // Not a language of this country here.
    { lang: "th" },
    { p256dh: "short" },
    { kind: "android", address: "a b" },
    { kind: "fax" },
  ])
    expect((await put(env, { ...me, ...wrong })).status, JSON.stringify(wrong)).toBe(400);
  expect((await put(env, null)).status).toBe(400);
  expect((await call(env, "DELETE", "/subscription", {})).status).toBe(400);
  expect((await call(env, "GET", "/subscription")).status).toBe(404);
  expect(delivered).toEqual([]);

  const limited = { ...env, LIMIT: { limit: async () => ({ success: false }) } } as FakeEnv;
  expect((await put(limited, me)).status).toBe(429);
  const from = async (origin: string) =>
    (await call(env, "OPTIONS", "/subscription", undefined, { Origin: origin })).headers.get(
      "Access-Control-Allow-Origin",
    );
  expect(await from(env.SITE)).toBe(env.SITE);
  expect(await from("https://example.com")).toBeNull();
});

it("writes to the Android app through Google", async () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const FIREBASE = JSON.stringify({
    project_id: "quakes",
    client_email: "a@b",
    private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  });
  const env = await fakeEnv({ FIREBASE });
  const phone = { kind: "android", address: "abc:DEF_1-2", ...MANDALAY, radius: 50, magnitude: 4 };
  expect((await put(env, { ...phone, lang: "my" })).status).toBe(204);
  expect((await put(env, { ...phone, lang: "en" })).status).toBe(204);
  quakes = [{ id: "a", magnitude: 5.1 }];
  await lookAtUsgs(env, NOW);
  await work(env);
  const [{ url, init }] = delivered as [{ url: string; init: RequestInit }];
  expect(url).toBe("https://fcm.googleapis.com/v1/projects/quakes/messages:send");
  const { message } = JSON.parse(init.body as string);
  expect(message).toMatchObject({ token: "abc:DEF_1-2", android: { priority: "HIGH" } });
  expect(message.data).toMatchObject({
    title: "Magnitude 5.1, 7 km from Mandalay",
    message: "10 km south of Mandalay. 5 January 2027 at 06:20 Myanmar time.",
    tag: "a",
    channelId: "earthquakes",
    body: '{"path":"/earthquake/a"}',
  });
  // The app was removed from the phone.
  reply = () => new Response("{}", { status: 404 });
  quakes = [{ id: "z", magnitude: 5.1, ago: 100 }];
  await lookAtUsgs(env, NOW);
  await work(env);
  expect(await count(env)).toBe(0);
});

it("tells people in every country, each in their words", async () => {
  const env = await fakeEnv();
  const tokyo = { kind: "android", address: "tokyo", ...TOKYO, magnitude: 4, lang: "en" };
  await put(env, await person("mandalay"));
  await put(env, await person("near-tokyo", { ...TOKYO, radius: 200 }));
  await put(env, await person("all-of-japan", { ...TOKYO, radius: 0 }));
  await put(
    env,
    await person("fiji", { region: "fj", town: "Labasa", latitude: -16.43, longitude: 179.36, radius: 200 }),
  );
  // In the north of Japan, too far from Tokyo.
  quakes = [{ id: "north", magnitude: 5, at: [143.2, 42.1], place: "60 km S of Obihiro, Japan" }];
  await lookAtUsgs(env, NOW);
  expect(await work(env)).toEqual(["all-of-japan"]);
  quakes = [{ id: "tokyo", magnitude: 5, at: [140.1, 35.6], place: "5 km W of Chiba, Japan" }];
  await lookAtUsgs(env, NOW);
  expect(await work(env)).toEqual(["all-of-japan", "near-tokyo"]);
  // On the other side of the date line.
  quakes = [{ id: "fiji", magnitude: 5, at: [-179.8, -16.5], place: "Fiji region" }];
  await lookAtUsgs(env, NOW);
  expect(await work(env)).toEqual(["fiji"]);

  const about = (id: string, at: [number, number], place: string | null, reader: Partial<Subscriber>) =>
    messageAbout({ id, magnitude: 5.1, time: NOW, longitude: at[0], latitude: at[1], depth: 10, felt: 0, place }, {
      ...tokyo,
      ...reader,
    } as Subscriber);
  expect(about("a", [140.1, 35.6], "5 km W of Chiba, Japan", {})).toEqual({
    title: "Magnitude 5.1, 38 km from Tokyo",
    body: "5 km west of Chiba. 5 January 2027 at 09:00 Japan time.",
    tag: "a",
    path: "/jp/earthquake/a",
    lang: "en",
  });
  // Old and first reports name no town.
  expect(about("a", [140.1, 35.6], null, {}).body).toMatch(/^38 km east of Tokyo\./);
  const chiangRai = { region: "th", town: "Chiang Rai", latitude: 19.91, longitude: 99.83, lang: "th" } as const;
  const thai = about("b", [99.7, 19.7], "10 km NW of Mae Lao, Thailand", chiangRai);
  expect(thai).toMatchObject({ path: "/thai/earthquake/b", lang: "th" });
  expect(thai.title).toContain("เชียงราย");
  expect(about("c", [96.1, 21.9], MANDALAY_PLACE, { ...MANDALAY, lang: "my" }).path).toBe("/my/earthquake/c");
  // The list of Myanmar ends at the border, but the shaking does not.
  expect(about("d", [99.9, 20.2], "Thailand", { ...MANDALAY }).path).toBe("/la/earthquake/d");
  // In the middle of the ocean, and in no list.
  expect(about("e", [-130, 10], "Pacific", {}).path).toBe("/jp");
});

it("asks the queue only when somebody wants to hear about it", async () => {
  const env = await fakeEnv();
  await put(env, await person("near"));
  quakes = Array.from({ length: 30 }, (_, i) => ({ id: `q${i}`, magnitude: 4 + i / 10, at: [-70, -50 + 3 * i] }));
  await lookAtUsgs(env, NOW);
  expect(env.tasks).toEqual([]);
  const known = async () => (await env.DB.prepare("SELECT id FROM sent").all<{ id: string }>()).results.length;
  // The rest a minute later.
  expect(await known()).toBe(12);
  await lookAtUsgs(env, NOW + 60);
  await lookAtUsgs(env, NOW + 120);
  expect(await known()).toBe(30);
  quakes = [{ id: "a", magnitude: 5 }];
  await lookAtUsgs(env, NOW);
  // One person needs one lane.
  expect(env.tasks).toHaveLength(1);
});

it("knows the country of a phone", async () => {
  const env = await fakeEnv();
  const from = async (code?: string) =>
    (await call(env, "GET", "/country", undefined, code ? { "CF-IPCountry": code } : {})).json();
  expect(await from("JP")).toEqual({ country: "jp" });
  expect(await from("MM")).toEqual({ country: "myanmar" });
  expect(await from("MY")).toEqual({ country: "malaysia" });
  // Unknown, hidden, and none at all.
  for (const code of ["XX", "T1", undefined]) expect(await from(code)).toEqual({ country: null });
});

it("finds the same countries as the site, a little inside the edge", async () => {
  const world = `${import.meta.dirname}/../../src/regions/world`;
  const read = (path: string) => JSON.parse(readFileSync(`${world}/${path}.json`, "utf8"));
  let count = 0;
  for (const id of ["jp", "ch", "fj", "ls", "cl", "gu", "us", "th"]) {
    const { country } = read(`borders/${id}`) as BordersFile;
    const box = regionOf(id)!.box;
    for (let i = 0; i < 400; i++) {
      // Spread over the box, and always the same.
      const x = (i * 0.6180339) % 1;
      const y = (i * 0.7548776) % 1;
      const point = {
        latitude: box.minlatitude - 1 + y * (box.maxlatitude - box.minlatitude + 2),
        longitude: box.minlongitude - 1 + x * (box.maxlongitude - box.minlongitude + 2),
      };
      const rings = country.map((ring) => turnRing(ring, box.minlongitude - 1));
      const km = rings.some((ring) => isInRing(point, ring))
        ? 0
        : Math.min(...rings.map((ring) => distanceToRingKm(point, ring)));
      const isFound = countriesAt(point).includes(id);
      if (km > 100) expect(isFound, `${id} ${km}`).toBe(false);
      if (km < 85) expect(isFound, `${id} ${km}`).toBe(true);
      if (isFound) count++;
    }
  }
  expect(count).toBeGreaterThan(500);
});
