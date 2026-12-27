import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findSame, joinLists } from "../core/join.ts";
import type { Earthquake } from "../core/earthquake.ts";
import type { Borders } from "../core/zone.ts";
import { listOf } from "../regions/lists.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";
import bordersFile from "../regions/thailand/borders.json" with { type: "json" };
import { THAILAND } from "../regions/thailand/region.ts";
import type { Loaded } from "./earthquake-list.ts";
import { fromRow, toRow } from "./history.ts";
import { readTmdFeed, readTmdYear, timeOf } from "./tmd.ts";
import { readUsgs } from "./usgs.ts";

const borders = bordersFile as unknown as Borders;

/** Copied from the real feed, except for the numbers. */
const item = (time: string, latitude: string, longitude: string, magnitude = "2.4", depth = "1") => `<item>
	<title>ต.ไทรโยค อ.ไทรโยค จ.กาญจนบุรี (Tambon Sai Yok, Amphoe SaiYok, Kanchanaburi)</title>
	<link>https://earthquake.tmd.go.th/inside-info.html?earthquake=17600</link>
	<geo:lat>${latitude}</geo:lat>
	<geo:long>${longitude}</geo:long>
	<tmd:depth>${depth}</tmd:depth>
	<tmd:magnitude>${magnitude}</tmd:magnitude>
	<tmd:time>${time} UTC</tmd:time>
</item>`;
const feed = (...items: string[]) => `<?xml version="1.0"?><rss><channel>${items.join("\n")}</channel></rss>`;
const row = (time: string, latitude: string, longitude: string, magnitude = "2.4") => ({
  OriginThai: "ต.ไทรโยค",
  DateTimeUTC: `${time}.000`,
  Depth: "1",
  Magnitude: magnitude,
  Latitude: latitude,
  Longitude: longitude,
});
const saiYok = item("2026-12-23 20:30:29", "14.480", "98.878");
const pai = item("2026-12-21 12:47:26", "19.477", "98.373");

describe("reading TMD", () => {
  it("reads every field, and measures the place from the nearest town", () =>
    expect(readTmdFeed(feed(saiYok), THAILAND, borders).quakes).toEqual([
      {
        id: "tmd20261223203029",
        magnitude: 2.4,
        time: Date.UTC(2026, 11, 23, 20, 30, 29) / 1000,
        longitude: 98.878,
        latitude: 14.48,
        depth: 1,
        place: expect.stringMatching(/^(\d+ km \w+ of|Near) [A-Z]/) as string,
        felt: 0,
        zone: "inside",
        nearBorder: false,
        source: "tmd",
      },
    ]));
  it("reads the same earthquake from the list of the year", () =>
    expect(
      readTmdYear({ DailyEarthquakes: [row("2026-12-23 20:30:29", "14.4800000", "98.8780000")] }, THAILAND, borders),
    ).toEqual(readTmdFeed(feed(saiYok), THAILAND, borders)));
  it("keeps what is close behind the border, and leaves out what is far", () => {
    const { quakes, from } = readTmdFeed(
      feed(item("2026-12-26 16:41:13", "11.037", "95.302"), item("2026-12-20 00:00:00", "20.7", "99.9"), pai),
      THAILAND,
      borders,
    );
    expect(quakes.map(({ zone }) => zone)).toEqual(["inside", "abroad"]);
    // The answer is complete from the oldest one on, wherever that was.
    expect(from).toBe(Date.UTC(2026, 11, 20) / 1000);
  });
  it("lists an earthquake once that TMD has twice", () =>
    expect(readTmdFeed(feed(saiYok, saiYok), THAILAND, borders).quakes).toHaveLength(1));
  it("skips one without a magnitude or a place", () =>
    expect(
      readTmdFeed(
        feed(saiYok, item("2026-12-23 20:30:29", "", "98.8"), item("2026-12-22 01:00:00", "14", "98.8", "")),
        THAILAND,
        borders,
      ).quakes,
    ).toHaveLength(1));
  it.each(["", "<html>busy</html>", feed()])("refuses a wrong feed: %s", (wrong) =>
    expect(() => readTmdFeed(wrong, THAILAND, borders)).toThrow(),
  );
  it.each([null, "wrong key", {}, { DailyEarthquakes: [] }, { DailyEarthquakes: [null] }])(
    "refuses a wrong list: %j",
    (wrong) => expect(() => readTmdYear(wrong, THAILAND, borders)).toThrow(),
  );
  it("comes back unchanged from the file format", () => {
    const { quakes } = readTmdFeed(feed(saiYok, pai), THAILAND, borders);
    expect(quakes.map((quake) => fromRow(toRow(quake)))).toEqual(quakes);
  });
});

const usgs = (id: string, time: number, longitude: number, latitude: number, mag = 4.5): Earthquake =>
  readUsgs(
    {
      features: [
        {
          id,
          properties: { mag, time: time * 1000, place: "12 km N of Pai, Thailand" },
          geometry: { coordinates: [longitude, latitude, 10] },
        },
      ],
    },
    THAILAND,
    borders,
  )[0]!;

describe("joining both lists", () => {
  const [found] = readTmdFeed(feed(pai), THAILAND, borders).quakes;
  const time = found!.time;
  it("shows an earthquake once, with the page of USGS", () => {
    const same = usgs("us1", time + 12, 98.9, 19.1);
    expect(joinLists([same], [found!])).toEqual([same]);
    expect(findSame([same], found!)).toBe(same);
  });
  it.each([
    ["another time", time + 60, 98.37, 19.47],
    ["another place", time + 5, 99.6, 8.5],
  ])("keeps both when they have %s", (_, when, longitude, latitude) =>
    expect(joinLists([usgs("us2", when, longitude, latitude)], [found!])).toHaveLength(2),
  );
  it("finds the page of an old link after USGS lists the earthquake too", async () => {
    const { findRenamed } = await listOf(THAILAND);
    const same = usgs("us1", time + 12, 98.9, 19.1);
    expect(findRenamed([same], found!.id)).toBe(same);
    expect(findRenamed([same], "us7000pn9s")).toBeUndefined();
    expect(timeOf("us7000pn9s")).toBeNull();
  });
});

describe("the list of Thailand", () => {
  const history = async () =>
    (await import("../regions/thailand/history.json", { with: { type: "json" } })).default.savedAt;
  const services = vi.fn<(url: string) => Promise<Response>>();
  let savedAt: number;
  const at = (seconds: number) => new Date((savedAt + seconds) * 1000).toISOString().slice(0, 19).replace("T", " ");
  const nothing = () => Response.json({ features: [] });

  beforeEach(async () => {
    savedAt = await history();
    vi.useFakeTimers({ now: (savedAt + 5 * 86_400) * 1000 });
    vi.stubGlobal("fetch", (url: string) => services(String(url)));
    vi.stubEnv("TMD_UID", "someone");
    vi.stubEnv("TMD_KEY", "secret");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.resetModules();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  const load = async (): Promise<Loaded> => (await import("../regions/thailand/list.ts")).THAILAND_LIST.load();
  const answers = (feedText: string | null, list: object[] | null) =>
    services.mockImplementation(async (url) => {
      if (url.includes("usgs")) return nothing();
      if (url.includes("rss")) return feedText === null ? new Response("", { status: 500 }) : new Response(feedText);
      return list === null ? new Response("", { status: 500 }) : Response.json({ DailyEarthquakes: list });
    });

  const newest = () => item(at(4 * 86_400), "19.477", "98.373");
  const middle = () => row(at(2 * 86_400), "19.4", "98.3");

  it("takes the newest from the feed and the rest from the list of the year", async () => {
    answers(feed(newest()), [middle(), row(at(-3 * 86_400), "19.4", "98.3")]);
    const { catalogue, isLive, gapSince } = await load();
    expect(catalogue.slice(0, 2).map(({ time }) => time - savedAt)).toEqual([4 * 86_400, 2 * 86_400]);
    expect({ isLive, gapSince }).toEqual({ isLive: true, gapSince: null });
  });
  it("says since when weak ones are missing if only the feed answers", async () => {
    answers(feed(newest()), null);
    const { catalogue, isLive, gapSince } = await load();
    expect(catalogue[0]!.time - savedAt).toBe(4 * 86_400);
    expect({ isLive, gapSince }).toEqual({ isLive: true, gapSince: savedAt });
  });
  it("shows USGS when TMD does not answer at all", async () => {
    answers(null, null);
    const { catalogue, isLive, gapSince } = await load();
    expect(catalogue.length).toBeGreaterThan(500);
    expect({ isLive, gapSince }).toEqual({ isLive: true, gapSince: savedAt });
  });
  it("does not wait for a slow list, and has it for the next visitor", async () => {
    services.mockImplementation(async (url) => {
      if (url.includes("usgs")) return nothing();
      if (url.includes("rss")) return new Response(feed(newest()));
      await new Promise((resolve) => setTimeout(resolve, 6000));
      return Response.json({ DailyEarthquakes: [middle(), row(at(-3 * 86_400), "19.4", "98.3")] });
    });
    const first = load();
    await vi.advanceTimersByTimeAsync(3000);
    expect((await first).gapSince).toBe(savedAt);
    await vi.advanceTimersByTimeAsync(61_000);
    expect((await load()).gapSince).toBeNull();
  });
  it("never asks TMD for Myanmar", async () => {
    answers(feed(newest()), []);
    services.mockClear();
    const { listOf } = await import("../regions/lists.ts");
    await (await listOf(MYANMAR)).load();
    expect(services.mock.calls.every(([url]) => url.includes("usgs"))).toBe(true);
  });
});
