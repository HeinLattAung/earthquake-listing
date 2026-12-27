import { inPeriod } from "./period.ts";
import { describe, expect, it } from "vitest";
import { between, mergeCatalogues, strongest, typical } from "./catalogue.ts";
import { DAY, type Earthquake } from "./earthquake.ts";
import { distanceKm, distanceToRingKm, isInRing, type Ring } from "./geo.ts";
import { findHeadline } from "./headline.ts";
import { describePlace, readPlace } from "./place.ts";
import { findSequences, reach } from "./sequences.ts";
import { momentOf, spanOf } from "./time.ts";
import { type Borders, findZone } from "./zone.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const YANGON = { latitude: 16.8, longitude: 96.16 };
const MANDALAY = { latitude: 21.96, longitude: 96.09 };

function quake(id: string, time: number, more: Partial<Earthquake> = {}): Earthquake {
  return {
    id,
    time,
    magnitude: 4.5,
    ...MANDALAY,
    depth: 10,
    place: id,
    felt: 0,
    zone: "inside",
    nearBorder: false,
    ...more,
  };
}
const ids = (quakes: readonly Earthquake[]) => quakes.map((q) => q.id);

describe("geometry", () => {
  // One degree wide, on the equator, so one degree is about 111 km each way.
  const square: Ring = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
    [0, 0],
  ];
  it("measures between cities", () => expect(distanceKm(YANGON, MANDALAY)).toBeCloseTo(574, 0));
  it("knows inside from outside", () => {
    expect(isInRing({ longitude: 0.5, latitude: 0.5 }, square)).toBe(true);
    expect(isInRing({ longitude: 1.5, latitude: 0.5 }, square)).toBe(false);
    expect(isInRing({ longitude: -0.5, latitude: 0.5 }, square)).toBe(false);
  });
  it("measures to the nearest side or corner", () => {
    expect(distanceToRingKm({ longitude: 2, latitude: 0.5 }, square)).toBeCloseTo(111.2, 0);
    expect(distanceToRingKm({ longitude: 0.5, latitude: 0.9 }, square)).toBeCloseTo(11.1, 1);
    expect(distanceToRingKm({ longitude: 2, latitude: 2 }, square)).toBeCloseTo(157.2, 0);
  });
});

describe("zone", () => {
  // Myanmar is a square with a neighbour on its left and the sea on its right.
  const borders: Borders = {
    country: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
    ],
    neighbours: [
      [
        [-1, 0],
        [0, 0],
        [0, 1],
        [-1, 1],
        [-1, 0],
      ],
    ],
  };
  const at = (longitude: number) => findZone({ longitude, latitude: 0.5 }, borders);
  it("accepts the inside", () => expect(at(0.5)).toEqual({ zone: "inside", nearBorder: false }));
  it("marks what is close to a land border", () => expect(at(0.05)).toEqual({ zone: "inside", nearBorder: true }));
  it("does not call the coast a border", () => expect(at(0.95)).toEqual({ zone: "inside", nearBorder: false }));
  it("accepts the sea close to the coast", () => expect(at(1.5)).toEqual({ zone: "offshore", nearBorder: false }));
  it("refuses the open sea", () => expect(at(2.5)).toBeNull());
  it("refuses a neighbour, even right at the border", () => expect(at(-0.01)).toBeNull());
});

describe("place", () => {
  it("writes directions as words and leaves out the country", () => {
    expect(describePlace("16 km S of Nyaungdon, Burma (Myanmar)", YANGON, MYANMAR)).toBe("16 km south of Nyaungdon");
    expect(describePlace("40 km WSW of Pyu, Myanmar", YANGON, MYANMAR)).toBe("40 km west-southwest of Pyu");
  });
  it("keeps the name of another country", () =>
    expect(describePlace("79 km SE of Phek, India", YANGON, MYANMAR)).toBe("79 km southeast of Phek, India"));
  it("repairs a broken name", () =>
    expect(describePlace("53 km S of K?ng Tung, Myanmar", YANGON, MYANMAR)).toBe("53 km south of Kengtung"));
  it.each([
    ["40 km E of W?ngjing, India", "40 km east of Wangjing, India"],
    ["40 km E of Wāngjing, India", "40 km east of Wangjing, India"],
    ["9 km N of Chur?ch?ndpur, India", "9 km north of Churachandpur, India"],
    ["76 km SW of Kēng Tung, Myanmar", "76 km southwest of Kengtung"],
  ])("writes %s with plain letters", (from, to) => expect(describePlace(from, YANGON, MYANMAR)).toBe(to));
  it("describes a record without a town from the nearest city", () => {
    expect(describePlace("Burma (Myanmar)", { latitude: 21.7, longitude: 95.9 }, MYANMAR)).toBe(
      "35 km southwest of Mandalay",
    );
    expect(
      describePlace("2025 Mandalay, Burma (Myanmar) Earthquake", { latitude: 22.01, longitude: 95.94 }, MYANMAR),
    ).toBe("Near Mandalay");
    expect(describePlace(null, { latitude: 17.7, longitude: 96.16 }, MYANMAR)).toMatch(
      /km north(west)? of (Bago|Yangon)/,
    );
  });
});

describe("catalogue", () => {
  const saved = [quake("c", 300), quake("b", 200), quake("a", 100)];
  it("joins live and saved earthquakes, newest first", () =>
    expect(ids(mergeCatalogues(saved, [quake("d", 400), quake("c", 300)], 250))).toEqual(["d", "c", "b", "a"]));
  it("drops a recent earthquake that USGS deleted", () =>
    expect(ids(mergeCatalogues(saved, [quake("d", 400)], 250))).toEqual(["d", "b", "a"]));
  it("uses the corrected version, without a copy", () => {
    const merged = mergeCatalogues(saved, [quake("b", 260, { magnitude: 5 })], 250);
    expect(ids(merged)).toEqual(["b", "a"]);
    expect(merged[0]!.magnitude).toBe(5);
  });
  it("finds a period: after the start, up to and including the end", () => {
    expect(ids(between(saved, 100, 200))).toEqual(["b"]);
    expect(ids(between(saved, 99))).toEqual(["c", "b", "a"]);
    expect(between(saved, 300)).toEqual([]);
    expect(between([], 0)).toEqual([]);
  });
  it("puts the newer first when two are equally strong", () => expect(ids(strongest(saved, 2))).toEqual(["c", "b"]));
  it("leaves unknown depths out of the typical depth", () =>
    expect(typical([quake("x", 2, { depth: null }), quake("y", 1, { depth: 90 })]).depth).toBe(90));
});

describe("headline", () => {
  const strong = quake("strong", 1000 * DAY, { magnitude: 6 });
  const small = quake("small", 1002 * DAY);
  it("is the latest earthquake on a usual day", () => {
    const usual = quake("usual", 1000 * DAY, { magnitude: 5.9 });
    expect(findHeadline([small, usual], 1003 * DAY)).toMatchObject({ quake: small, isStrong: false });
  });
  it("stays with a strong one for 7 days and counts what followed", () =>
    expect(findHeadline([small, strong], 1003 * DAY)).toEqual({ quake: strong, isStrong: true, since: [small] }));
  it("goes back to the latest after 7 days", () =>
    expect(findHeadline([small, strong], 1007 * DAY)).toMatchObject({ quake: small, isStrong: false }));
  it("is empty without earthquakes", () => expect(findHeadline([], DAY)).toBeNull());
});

describe("sequences", () => {
  it("uses the published reach", () => {
    // Gardner and Knopoff's table: magnitude 5 reaches 40 km and 155 days (rounded from the formula's 143).
    expect(reach(5).km).toBeCloseTo(40, 0);
    expect(reach(5).seconds / DAY).toBeCloseTo(143.7, 0);
  });
  const main = quake("main", 100 * DAY, { magnitude: 6 });
  const first = quake("first", 101 * DAY, { latitude: 22.3, magnitude: 5 });
  // Out of reach of the main one (54 km), within reach of the first (40 km).
  const second = quake("second", 102 * DAY, { latitude: 22.6 });
  const others = [
    quake("too deep", 102.5 * DAY, { depth: 130 }),
    quake("too far", 103 * DAY, YANGON),
    quake("too late", 2000 * DAY),
  ];
  it("follows links from one earthquake to the next, and nothing else", () => {
    const [group, ...rest] = findSequences([others[2]!, others[1]!, others[0]!, second, first, main]);
    expect(rest).toEqual([]);
    expect(group!.main.id).toBe("main");
    expect(group!.others.map(({ quake, steps }) => [quake.id, steps])).toEqual([
      ["first", 1],
      ["second", 2],
    ]);
  });
  it("can have smaller earthquakes before the main one", () => {
    const before = quake("before", 99.9 * DAY);
    expect(
      findSequences([first, main, before])[0]!
        .others.map((o) => o.quake.id)
        .sort(),
    ).toEqual(["before", "first"]);
  });
});

describe("time", () => {
  it("is Myanmar time, 6 hours 30 minutes ahead of UTC", () =>
    expect(momentOf(Date.UTC(2025, 2, 28, 18, 20, 53) / 1000, "Asia/Yangon")).toEqual({
      year: 2025,
      month: 2,
      day: 29,
      clock: "00:50",
    }));
  it.each([
    [-5, 0, "minute"],
    [30, 0, "minute"],
    [60, 1, "minute"],
    [3599, 59, "minute"],
    [7200, 2, "hour"],
    [DAY, 1, "day"],
    [59 * DAY, 59, "day"],
    [90 * DAY, 2, "month"],
    [800 * DAY, 2, "year"],
  ])("%i seconds is %i %s", (seconds, count, unit) => expect(spanOf(seconds)).toEqual({ count, unit }));
});

describe("a place taken apart again", () => {
  it.each([
    ["16 km south of Nyaungdon", { town: "Nyaungdon", km: 16, direction: "south" }],
    ["40 km west-southwest of Phek, India", { town: "Phek, India", km: 40, direction: "west-southwest" }],
    ["Near Mandalay", { town: "Mandalay", km: 0, direction: null }],
  ])("%s", (place, parts) => expect(readPlace(place)).toEqual(parts));
});

it("shows only what is in the period", () => {
  const recent = quake("recent", 9000 * DAY);
  const old = quake("old", 8600 * DAY);
  expect(inPeriod([recent, old], "1y", recent.time + 5)).toEqual([recent]);
  expect(inPeriod([recent, old], "10y", recent.time - 5)).toEqual([old]);
});
