import { describe, expect, it } from "vitest";
import { newestFirst, DAY, type Earthquake } from "./earthquake.ts";
import { findGroup, howUsual, isAssumedDepth, nearby } from "./surroundings.ts";

const START = 1_700_000_000;
const quake = (id: string, days: number, magnitude: number, latitude = 21.96): Earthquake => ({
  id,
  magnitude,
  latitude,
  time: START + days * DAY,
  longitude: 96.09,
  depth: 10,
  place: `near ${id}`,
  felt: 0,
  zone: "inside",
  nearBorder: false,
});

const main = quake("main", 0, 7);
const list = [
  quake("early", -3, 4.2),
  main,
  quake("late", 0.5, 5.1),
  quake("later", 9, 4.4),
  quake("far", 1, 5, 27),
].sort(newestFirst);

describe("the surroundings of an earthquake", () => {
  it("keeps what is close, and the earthquake itself", () => {
    expect(nearby(list, main).map((q) => q.id)).toEqual(["later", "late", "main", "early"]);
  });
  it("says how usual it is", () => {
    const around = nearby(list, main);
    expect(howUsual(main, around)).toMatchObject({ others: 3, asStrong: 0 });
    expect(howUsual(around[0]!, around)).toMatchObject({ others: 3, asStrong: 2 });
    expect(howUsual(main, [main])).toEqual({ others: 0, asStrong: 0, typicalMagnitude: null });
  });
});

describe("before and after", () => {
  it("separates what came before from what followed", () => {
    const group = findGroup(list, main)!;
    expect(group.before.map((q) => q.id)).toEqual(["early"]);
    expect(group.after.map((q) => q.id)).toEqual(["later", "late"]);
  });
  it("links a weaker one to the strongest", () => {
    const late = list.find((q) => q.id === "late")!;
    expect(findGroup(list, late)!.main.id).toBe("main");
  });
  it("finds nothing for one that stands alone", () => {
    expect(
      findGroup(
        list,
        list.find((q) => q.id === "far")!,
      ),
    ).toBeNull();
  });
});

it("only doubts the depths USGS assumes", () => {
  expect([10, 33, 35, 107].map(isAssumedDepth)).toEqual([true, true, true, false]);
});
