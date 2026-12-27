import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findSame, joinLists } from "../core/join.ts";
import type { Earthquake } from "../core/earthquake.ts";
import type { RegionId } from "../core/region.ts";
import { listOf, readFiles } from "../regions/lists.ts";
import { loadRegion } from "../regions/load-region.ts";
import { wordsFor } from "../words/words.ts";
import { createList } from "./earthquake-list.ts";
import { readBmkg } from "./bmkg.ts";
import { geonetUrl, readGeonet } from "./geonet.ts";
import { readJma, readPosition } from "./jma.ts";

const open = async (id: RegionId) => {
  const region = await loadRegion(id);
  return { region, borders: (await readFiles(region)).borders };
};
const japan = await open("jp");
const newZealand = await open("nz");
const indonesia = await open("id");

/** Copied from the real lists. */
const jma = (more: object = {}) => ({
  ctt: "20261227132633",
  eid: "20261227132355",
  ift: "発表",
  at: "2026-12-27T13:23:00+09:00",
  cod: "+32.4+130.5-10000/",
  mag: "2.3",
  maxi: "1",
  ...more,
});
const readJapan = (...rows: unknown[]) => readJma(rows, japan.region, japan.borders).quakes;

describe("reading JMA", () => {
  it("reads every field, with the time of Japan", () =>
    expect(readJapan(jma())).toEqual([
      {
        id: "jma20261227132355",
        magnitude: 2.3,
        time: Date.UTC(2026, 11, 27, 4, 23) / 1000,
        longitude: 130.5,
        latitude: 32.4,
        depth: 10,
        place: expect.stringMatching(/^(\d+ km \w+ of|Near) [A-Z]/) as string,
        felt: 0,
        zone: "offshore",
        nearBorder: false,
        source: "jma",
      },
    ]));
  it("takes the newest of several reports, wherever it is in the list", () => {
    const first = jma({ ctt: "20261227132500", cod: "", mag: "" });
    const later = jma({ ctt: "20261227133500", mag: "2.9" });
    expect(readJapan(first, later, jma()).map(({ magnitude }) => magnitude)).toEqual([2.9]);
    // A later report without a place does not take the place away.
    expect(readJapan({ ...first, ctt: "20261227140000" }, later)).toHaveLength(1);
  });
  it("leaves out what JMA took back, what is far away, and what has no magnitude yet", () => {
    const other = { eid: "20261227060906" };
    expect(readJapan(jma(other), jma(), jma({ ctt: "20261227133500", ift: "取消" }))).toHaveLength(1);
    expect(readJapan(jma({ ...other, cod: "+51.6+177.0/", mag: "7.5" }), jma())).toHaveLength(1);
    expect(readJapan(jma({ ...other, mag: "Ｍ不明" }), jma({ ...other, mag: "" }), jma())).toHaveLength(1);
  });
  it("reads both ways to write a position", () => {
    expect(readPosition("+32.4+130.5+0/")).toEqual({ latitude: 32.4, longitude: 130.5, depth: 0 });
    expect(readPosition("+51.6+177.0/")).toEqual({ latitude: 51.6, longitude: 177, depth: null });
    const corrected = readPosition("+4341.3+14658.7-52000/")!;
    expect(corrected.latitude).toBeCloseTo(43.688, 3);
    expect(corrected.longitude).toBeCloseTo(146.978, 3);
    expect(readPosition("-07.2-123.5-10000/")).toEqual({ latitude: -7.2, longitude: -123.5, depth: 10 });
    expect(readPosition("")).toBeNull();
  });
  it.each([null, {}, [], [null], [{ eid: "x" }], [jma({ cod: "" })]])("refuses a wrong list: %j", (wrong) =>
    expect(() => readJma(wrong, japan.region, japan.borders)).toThrow(),
  );
});

const NOW = Date.UTC(2026, 11, 27, 6) / 1000;
const geonet = (more: object = {}, coordinates = [173.58140564, -42.160701752]) => ({
  properties: {
    publicid: "2026p973579",
    eventtype: "earthquake",
    origintime: "2026-12-27T05:23:14.059Z",
    magnitude: 3.0858746,
    depth: 5.4,
    ...more,
  },
  geometry: { coordinates },
});
const readNewZealand = (...features: unknown[]) =>
  readGeonet({ features }, 0, newZealand.region, newZealand.borders, NOW).quakes;

describe("reading GeoNet", () => {
  it("reads every field", () =>
    expect(readNewZealand(geonet())).toMatchObject([
      {
        id: "2026p973579",
        magnitude: 3.1,
        time: Date.UTC(2026, 11, 27, 5, 23, 14) / 1000,
        longitude: 173.581,
        latitude: -42.161,
        depth: 5,
        zone: "inside",
        source: "geonet",
      },
    ]));
  it("counts longitudes over the date line, as the map does", () =>
    expect(readNewZealand(geonet({}, [-177.9, -29.3]))[0]!.longitude).toBe(182.1));
  it("leaves out blasts, and what nobody confirmed for a day", () => {
    expect(readNewZealand(geonet({ eventtype: "quarry blast" }))).toEqual([]);
    const unchecked = { eventtype: undefined };
    expect(readNewZealand(geonet(unchecked))).toHaveLength(1);
    expect(readNewZealand(geonet({ ...unchecked, origintime: "2026-12-25T05:23:14.059Z" }))).toEqual([]);
  });
  it("takes a list without earthquakes, but no other answer", () => {
    expect(readNewZealand()).toEqual([]);
    for (const wrong of [null, {}, { features: "busy" }, { features: [{}] }])
      expect(() => readGeonet(wrong, 0, newZealand.region, newZealand.borders, NOW)).toThrow();
  });
  it("asks for both sides of the date line", () => {
    const url = new URL(geonetUrl(newZealand.region, NOW));
    expect(url.searchParams.get("bbox")).toBe("164.24,-53.6,-174.47,-28.22");
    expect(url.searchParams.get("startdate")).toBe("2026-12-27T06:00:00");
  });
});

const bmkg = (more: object = {}) => ({
  DateTime: "2026-12-27T04:03:09+00:00",
  Coordinates: "-3.12,127.17",
  Magnitude: "5.2",
  Kedalaman: "10 km",
  ...more,
});
const list = (...gempa: unknown[]) => ({ Infogempa: { gempa } });
const readIndonesia = (...answers: unknown[]) => readBmkg(answers, indonesia.region, indonesia.borders).quakes;

describe("reading BMKG", () => {
  it("reads every field, and an earthquake in both lists once", () => {
    const weak = bmkg({ DateTime: "2026-12-26T01:00:00+00:00", Magnitude: "2.9" });
    expect(readIndonesia(list(bmkg(), weak), list(bmkg()))).toMatchObject([
      {
        id: "bmkg20261227040309",
        magnitude: 5.2,
        time: Date.UTC(2026, 11, 27, 4, 3, 9) / 1000,
        longitude: 127.17,
        latitude: -3.12,
        depth: 10,
        source: "bmkg",
      },
      { id: "bmkg20261226010000", magnitude: 2.9 },
    ]);
  });
  it("skips a row that cannot be read", () =>
    expect(readIndonesia(list(bmkg(), null, bmkg({ Coordinates: "-" }), bmkg({ DateTime: "" })))).toHaveLength(1));
  it.each([null, {}, list(), list(null), { Infogempa: { gempa: {} } }])("refuses a wrong list: %j", (wrong) =>
    expect(() => readIndonesia(wrong)).toThrow(),
  );
});

describe("joining with USGS", () => {
  const usgsLike = (quake: Earthquake, seconds: number, north: number): Earthquake => {
    const at = { time: quake.time + seconds, latitude: quake.latitude + north };
    return { ...quake, id: "us1", ...at, source: undefined };
  };
  const [felt] = readJapan(jma());
  const [strong] = readIndonesia(list(bmkg()));

  it("allows for the minutes of JMA", () => {
    const same = usgsLike(felt!, 58, 0.2);
    expect(joinLists([same], [felt!])).toEqual([same]);
    expect(joinLists([usgsLike(felt!, 58, 1.5)], [felt!])).toHaveLength(2);
  });
  it("is stricter where the time is exact", () => {
    expect(findSame([usgsLike(strong!, 5, 0.2)], strong!)).toBeDefined();
    expect(findSame([usgsLike(strong!, 58, 0.2)], strong!)).toBeUndefined();
  });
});

describe("the lists of the three countries", () => {
  const services = vi.fn<(url: string) => Promise<Response>>();
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW * 1000 });
    vi.stubGlobal("fetch", (url: string) => services(String(url)));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const usgsFeature = (time: number, [longitude, latitude]: number[]) => ({
    id: "us99",
    properties: { mag: 5.3, time: time * 1000, place: null, felt: 2 },
    geometry: { coordinates: [longitude, latitude, 10] },
  });

  it.each([
    ["jp", "jma.go.jp", () => [jma()], "jma20261227132355", [130.5, 32.4]],
    ["nz", "geonet.org.nz", () => ({ features: [geonet()] }), "2026p973579", [173.58, -42.16]],
    ["id", "bmkg.go.id", () => list(bmkg()), "bmkg20261227040309", [127.17, -3.12]],
  ] as const)("%s", async (id, host, answer, ownId, at) => {
    const region = await loadRegion(id);
    const country = await listOf(region);
    const t = wordsFor("en", region);
    let usgs: object[] = [];
    let isUp = true;
    services.mockImplementation(async (url) => {
      if (url.includes("usgs")) return Response.json({ features: usgs });
      if (!url.includes(host)) throw new Error(`Asked ${url}`);
      return isUp ? Response.json(answer()) : new Response("", { status: 503 });
    });
    const first = await country.load();
    const own = first.catalogue.find((quake) => quake.id === ownId)!;
    expect(own.source).toBeDefined();
    expect(first).toMatchObject({ isLive: true, gapSince: null });

    // The app opens with its last list. What only the service listed is still not from USGS.
    const later = createList(region, (await readFiles(region)).borders, { savedAt: NOW - 86_400, earthquakes: [] });
    later.startWith(country.toKeep(first));
    usgs = [usgsFeature(own.time + 4, [...at])];
    isUp = false;
    expect((await later.load()).catalogue.map((quake) => quake.id)).toEqual(["us99"]);
    isUp = true;

    // USGS lists it a little later. The old link leads there.
    usgs = [usgsFeature(own.time + 4, [...at])];
    vi.setSystemTime((NOW + 120) * 1000);
    const second = await country.load();
    expect(second.catalogue.some((quake) => quake.id === ownId)).toBe(false);
    expect(country.findRenamed(second.catalogue, ownId)?.id).toBe("us99");
    expect(country.findRenamed(second.catalogue, "us7000pn9s")).toBeUndefined();

    // The page says so when the service is gone for longer.
    isUp = false;
    vi.setSystemTime((NOW + 3600) * 1000);
    const third = await country.load();
    expect(third).toMatchObject({ isLive: true, gapSince: NOW + 120 });
    expect(t.common.gapSince(third.gapSince!)).toContain("What USGS lists is still here.");
  });
});
