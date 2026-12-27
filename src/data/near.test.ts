import { describe, expect, it } from "vitest";
import { findAround, inOrder, isCovered, nearestOf, readNear, readOutline, writeNear } from "../core/near.ts";
import { MYANMAR_LIST } from "../regions/myanmar/list.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;

const town = (name: string) => MYANMAR.towns.find((each) => each.name === name)!;
const found = findAround(saved, town("Mandalay"), 100);

describe("around a place", () => {
  it("keeps what is inside, newest first", () => {
    expect(found.length).toBeGreaterThan(20);
    expect(found.every(({ km }) => km <= 100)).toBe(true);
    expect(found.map(({ quake }) => quake.time)).toEqual(found.map(({ quake }) => quake.time).sort((a, b) => b - a));
    expect(findAround(saved, town("Mandalay"), 200).length).toBeGreaterThan(found.length);
  });
  it("sorts by distance and by strength", () => {
    expect(inOrder(found, "nearest")[0]).toBe(nearestOf(found));
    expect(inOrder(found, "strongest")[0]!.quake.magnitude).toBe(
      Math.max(...found.map(({ quake }) => quake.magnitude)),
    );
    expect(inOrder(found, "newest")).toBe(found);
    expect(nearestOf([])).toBeNull();
  });
});

describe("where the list has earthquakes", () => {
  const outline = readOutline(MYANMAR.land);
  // It names earthquakes far out at sea.
  it("has every town but one on the Andaman Islands", () => {
    expect(MYANMAR.towns.filter((each) => !isCovered(each, outline)).map(({ name }) => name)).toEqual([
      "Bamboo Flat, India",
    ]);
  });
  it.each([
    ["Bangkok", 13.75, 100.5],
    ["Singapore", 1.35, 103.82],
    ["London", 51.5, -0.12],
  ])("does not reach %s", (_, latitude, longitude) => expect(isCovered({ latitude, longitude }, outline)).toBe(false));
});

describe("the address of the page", () => {
  const read = (query: string) => readNear(new URLSearchParams(query), MYANMAR.towns);
  it("can be read back", () => {
    const query = "near=Kyaukse&within=50&period=all&sort=nearest";
    expect(writeNear(read(query))).toBe(query);
    expect(writeNear(read(""))).toBe("");
  });
  it("leaves out what makes no sense", () =>
    expect(read("near=Atlantis&within=7&period=2y&sort=up")).toEqual({
      town: null,
      radius: 100,
      period: "1y",
      order: "newest",
    }));
});
