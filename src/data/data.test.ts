import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { between, mergeCatalogues } from "../core/catalogue.ts";
import { findSequences } from "../core/sequences.ts";
import type { Borders } from "../core/zone.ts";
import bordersFile from "../regions/myanmar/borders.json" with { type: "json" };
import historyFile from "../regions/myanmar/history.json" with { type: "json" };
import { fromRow, type HistoryFile, toRow } from "./history.ts";
import type { Loaded } from "./earthquake-list.ts";
import { readUsgs, usgsUrl } from "./usgs.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const borders = bordersFile as unknown as Borders;
const history = historyFile as unknown as HistoryFile;
const saved = history.earthquakes.map(fromRow);

/** Shaped like a real USGS record, with real positions. */
function feature(id: string, place: string, longitude: number, latitude: number, more: object = {}) {
  return {
    type: "Feature",
    id,
    properties: { mag: 4.6, place, time: 1_797_652_836_000, felt: null, type: "earthquake", ...more },
    geometry: { type: "Point", coordinates: [longitude, latitude, 10.4] },
  };
}
const answer = (...features: unknown[]) => ({ type: "FeatureCollection", features });
const nyaungdon = feature("nyaungdon", "16 km S of Nyaungdon, Burma (Myanmar)", 95.66, 16.9);

describe("first bug: today's earthquakes were missing", () => {
  it("asks USGS without an end", () => {
    const url = new URL(usgsUrl(MYANMAR, 1_797_000_000));
    expect(url.searchParams.has("endtime")).toBe(false);
    expect(url.searchParams.get("starttime")).toBe("2026-12-11T14:40:00.000Z");
  });
});

describe("second bug: earthquakes were chosen by name", () => {
  const read = (...features: unknown[]) => readUsgs(answer(...features), MYANMAR, borders).map((q) => [q.id, q.zone]);
  it("keeps one inside the border that is named after a town in India", () =>
    expect(read(feature("us6000uhau", "79 km SE of Phek, India", 95.1, 25.2))).toEqual([["us6000uhau", "inside"]]));
  it("keeps one at sea near Yangon", () => {
    const found = saved.find((q) => q.magnitude === 5.2 && q.zone === "offshore" && q.felt >= 60);
    expect(found?.place).toBe("41 km south-southeast of Syriam");
  });
  it("refuses ones in India, China, Thailand and the open sea", () =>
    expect(
      read(
        feature("imphal", "near Imphal, India", 93.94, 24.8),
        feature("kunming", "near Dali, China", 100.2, 25.6),
        feature("chiang-mai", "near Chiang Mai, Thailand", 98.98, 18.79),
        feature("sea", "Bay of Bengal", 91.2, 16),
      ),
    ).toEqual([]));
  it("refuses one in Thailand that is named after a town in Myanmar", () =>
    expect(read(feature("x", "150 km E of Loikaw, Myanmar", 98.6, 19.3))).toEqual([]));
});

describe("reading USGS", () => {
  it("reads every field", () =>
    expect(readUsgs(answer(nyaungdon), MYANMAR, borders)[0]).toEqual({
      id: "nyaungdon",
      magnitude: 4.6,
      time: 1_797_652_836,
      longitude: 95.66,
      latitude: 16.9,
      depth: 10,
      place: "16 km south of Nyaungdon",
      felt: 0,
      zone: "inside",
      nearBorder: false,
    }));
  it("skips a record without a magnitude and a broken one, and keeps the rest", () =>
    expect(
      readUsgs(
        answer({ ...nyaungdon, properties: { ...nyaungdon.properties, mag: null } }, null, { id: 1 }, nyaungdon),
        MYANMAR,
        borders,
      ),
    ).toHaveLength(1));
  it("accepts an empty period", () => expect(readUsgs(answer(), MYANMAR, borders)).toEqual([]));
  it.each([null, "error page", {}, { features: "none" }, answer({ changed: true })])(
    "refuses a wrong answer: %j",
    (wrong) => expect(() => readUsgs(wrong, MYANMAR, borders)).toThrow(),
  );
});

describe("saved history", () => {
  it("is newest first, without copies", () => {
    expect(saved.every((q, i) => i === 0 || saved[i - 1]!.time >= q.time)).toBe(true);
    expect(new Set(saved.map((q) => q.id)).size).toBe(saved.length);
  });
  it("comes back unchanged from the file format", () => expect(saved.map(toRow)).toEqual(history.earthquakes));
  it("groups the 2025 Mandalay earthquake with what followed", () => {
    const group = findSequences(saved).find(({ main }) => main.id === "us7000pn9s")!;
    expect(group.main.magnitude).toBe(7.7);
    expect(group.others.length).toBeGreaterThan(50);
    // The magnitude 6.7 came 12 minutes later.
    expect(group.others.some(({ quake }) => quake.magnitude === 6.7)).toBe(true);
  });
});

describe("loading", () => {
  let loadEarthquakes: () => Promise<Loaded>;
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // A new copy for each test, because the module remembers the last answer.
    vi.resetModules();
    const { MYANMAR_LIST } = await import("../regions/myanmar/list.ts");
    loadEarthquakes = MYANMAR_LIST.load;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const recent = feature("new", "16 km S of Nyaungdon, Burma (Myanmar)", 95.66, 16.9, {
    time: (history.savedAt + 60) * 1000,
  });

  it("adds a new earthquake to the history", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(answer(recent)));
    const { catalogue, isLive } = await loadEarthquakes();
    expect(isLive).toBe(true);
    expect(catalogue[0]!.id).toBe("new");
    expect(catalogue.at(-1)).toEqual(saved.at(-1));
  });
  it.each([
    ["the network fails", () => Promise.reject(new TypeError("fetch failed"))],
    ["USGS has an error", () => Promise.resolve(new Response("busy", { status: 503 }))],
    ["USGS sends something else", () => Promise.resolve(new Response("<html>"))],
  ])("shows the saved list when %s", async (_, reply) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(reply);
    expect(await loadEarthquakes()).toEqual({ catalogue: saved, isLive: false, asOf: history.savedAt, gapSince: null });
  });
  it("shares one request for a minute, then waits for new data instead of showing old", async () => {
    const usgs = vi.spyOn(globalThis, "fetch").mockImplementation(async () => Response.json(answer()));
    await Promise.all([loadEarthquakes(), loadEarthquakes()]);
    vi.setSystemTime(Date.now() + 59_000);
    await loadEarthquakes();
    expect(usgs).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 10 * 3_600_000);
    usgs.mockImplementation(async () => Response.json(answer(recent)));
    expect((await loadEarthquakes()).catalogue[0]!.id).toBe("new");
    expect(usgs).toHaveBeenCalledTimes(2);
  });
  it("tries again 10 seconds after a failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const usgs = vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("fetch failed"));
    expect((await loadEarthquakes()).isLive).toBe(false);
    usgs.mockImplementation(async () => Response.json(answer(recent)));
    vi.setSystemTime(Date.now() + 10_000);
    expect((await loadEarthquakes()).isLive).toBe(true);
  });
  it("leaves no gap between saved and live", () => {
    const liveFrom = history.savedAt - 30 * 86_400;
    const live = between(saved, liveFrom - 1);
    expect(mergeCatalogues(saved, live, liveFrom)).toEqual(saved);
  });
});

it("has no broken letters in the saved places", () => {
  expect(saved.filter((quake) => /[?āē]/.test(quake.place))).toEqual([]);
});
