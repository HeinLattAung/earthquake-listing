import { describe, expect, it } from "vitest";
import {
  applyFilters,
  countByDecade,
  firstOf,
  noFilters,
  readFilters,
  writeFilters,
  yearRange,
} from "../core/filters.ts";
import { findTowns, nearestTown } from "../core/find-towns.ts";
import { distanceKm } from "../core/geo.ts";
import { MYANMAR_LIST } from "../regions/myanmar/list.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;

const YEAR = 2026;
const now = Date.UTC(2026, 11, 26) / 1000;
const read = (query: string) => readFilters(new URLSearchParams(query), MYANMAR.towns, YEAR);
const usual = noFilters(YEAR);

describe("filters in the address", () => {
  it("is empty when nothing is chosen", () => {
    expect(writeFilters(usual, YEAR)).toBe("");
    expect(read("")).toEqual(usual);
  });
  it("comes back the same", () => {
    const query = "near=Mandalay&from=1950&to=1980&magnitude=5&depth=shallow&sort=strongest";
    expect(writeFilters(read(query), YEAR)).toBe(query);
  });
  it("leaves out what makes no sense", () => {
    expect(read("near=Atlantis&from=abc&to=99999&magnitude=3.7&depth=x&sort=y")).toEqual(usual);
    expect(read("from=1700&to=3000")).toEqual(usual);
    expect(read("from=2000&to=1990")).toMatchObject({ from: 1990, to: 2000 });
    expect(read("near=mandalay").near?.name).toBe("Mandalay");
  });
});

describe("filtering", () => {
  it("keeps everything without filters", () =>
    expect(applyFilters(saved, usual, now, MYANMAR)).toHaveLength(saved.length));
  it("applies all of them together", () => {
    const filters = read("near=Mandalay&from=1990&magnitude=5&depth=shallow");
    const found = applyFilters(saved, filters, now, MYANMAR);
    expect(found.length).toBeGreaterThan(5);
    for (const quake of found) {
      expect(quake.magnitude).toBeGreaterThanOrEqual(5);
      expect(quake.depth).toBeLessThan(30);
      expect(distanceKm(quake, filters.near!)).toBeLessThanOrEqual(100);
    }
  });
  it("begins the year in Myanmar, not in London", () => {
    const { start, end } = yearRange({ from: 2020, to: 2020 }, now, MYANMAR);
    expect(new Date(start * 1000).toISOString()).toBe("2019-12-31T17:30:00.000Z");
    expect(new Date(end * 1000).toISOString()).toBe("2020-12-31T17:29:59.000Z");
  });
  it("counts every earthquake in exactly one year and one decade", () => {
    let sum = 0;
    for (let year = 1900; year <= YEAR; year++)
      sum += applyFilters(saved, { ...usual, from: year, to: year }, now, MYANMAR).length;
    expect(sum).toBe(saved.length);
    expect(countByDecade(saved, YEAR, MYANMAR).reduce((total, { all }) => total + all, 0)).toBe(saved.length);
  });
  it("orders by strength", () => {
    const magnitudes = firstOf(saved, "strongest", 50).map((quake) => quake.magnitude);
    expect(magnitudes).toEqual(magnitudes.toSorted((a, b) => b - a));
  });
});

describe("finding a town", () => {
  const find = (text: string) => findTowns(MYANMAR.towns, text, 6).map(({ name }) => name);
  it("puts names that begin with the text first", () => {
    expect(find("my")[0]).toBe("Myanaung");
    expect(find("MANDA")).toEqual(["Mandalay"]);
    expect(find("lay")).toContain("Mandalay");
  });
  it("knows old names and spaces", () => {
    expect(find("Rangoon")).toEqual(["Yangon"]);
    expect(find("nay pyi")).toEqual(["Naypyidaw"]);
  });
  it("finds nothing for nothing", () => {
    expect(find("  ")).toEqual([]);
    expect(find("zzz")).toEqual([]);
  });
  it("knows the nearest one", () => {
    expect(nearestTown(MYANMAR.towns, { latitude: 21.97, longitude: 96.1 })?.name).toBe("Mandalay");
    expect(nearestTown(MYANMAR.towns, { latitude: 10, longitude: 91 })).toBeNull();
  });
});
