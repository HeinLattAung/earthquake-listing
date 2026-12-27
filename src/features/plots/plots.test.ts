import { wordsFor } from "../../words/words.ts";
import { describe, expect, it } from "vitest";
import { inPeriod, type Period } from "../../core/period.ts";
import { layoutAxis, yearTicks } from "./axis-layout.ts";
import { layoutDepth } from "./depth-layout.ts";
import { nearestQuake } from "./plot.ts";
import { MYANMAR_LIST } from "../../regions/myanmar/list.ts";
import { MYANMAR } from "../../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;
const en = wordsFor("en", MYANMAR);

const now = saved[0]!.time + 86_400;
const yangon = MYANMAR.cities.find((city) => city.name === "Yangon")!;
const pathein = MYANMAR.cities.find((city) => city.name === "Pathein")!;

// The sizes that the CSS gives: phone, tablet, desktop.
const sizes = [
  { width: 288, height: 384, depth: 360 },
  { width: 358, height: 460, depth: 360 },
  { width: 740, height: 600, depth: 656 },
  { width: 1296, height: 674, depth: 656 },
];
const cases = sizes.flatMap((size) => (["1y", "10y", "all"] as Period[]).map((period) => ({ ...size, period })));

describe.each(cases)("plots of $period at $width pixels", ({ width, height, depth, period }) => {
  const quakes = inPeriod(saved, period, now);
  const axis = layoutAxis({ size: { width, height }, quakes, period, now, city: yangon, region: MYANMAR, t: en });
  const under = layoutDepth({ size: { width, height: depth }, quakes, city: yangon, region: MYANMAR, t: en });

  it("keeps every dot inside the plot", () => {
    const outside = (x: number, y: number, bottom: number) => x < 0 || x > width || y < 0 || y > bottom;
    expect(axis.dots.filter(({ x, y }) => outside(x, y, height))).toEqual([]);
    expect(under.dots.filter(({ x, y }) => outside(x, y, depth))).toEqual([]);
  });
  it("draws each earthquake twice at the same height", () => {
    expect(axis.dots).toHaveLength(quakes.length * 2);
    for (let i = 0; i < axis.dots.length; i += 2) {
      expect(axis.dots[i]!.quake).toBe(axis.dots[i + 1]!.quake);
      expect(axis.dots[i]!.y).toBe(axis.dots[i + 1]!.y);
    }
  });
  it("leaves room between the dates and keeps dots above them", () => {
    expect(axis.ticks.length).toBeGreaterThan(1);
    for (let i = 1; i < axis.ticks.length; i++) expect(axis.ticks[i]!.x - axis.ticks[i - 1]!.x).toBeGreaterThan(36);
    expect(Math.max(...axis.dots.map(({ y }) => y))).toBeLessThan(axis.floor);
  });
});

it("gives way to your city when names would collide", () => {
  const size = { width: 1296, height: 674 };
  const labels = layoutAxis({
    size,
    quakes: saved,
    period: "all",
    now,
    city: pathein,
    region: MYANMAR,
    t: en,
  }).cityLabels;
  expect(labels.map(({ text }) => text).sort()).toEqual(["Mandalay", "Myitkyina", "Naypyidaw", "Pathein"]);
});

it("finds the nearest dot, but only within reach", () => {
  const [near, far] = saved;
  const dots = [
    { quake: near!, x: 10, y: 10, r: 2, kind: "deep" as const },
    { quake: far!, x: 30, y: 10, r: 2, kind: "deep" as const },
  ];
  expect(nearestQuake(dots, 13, 10)).toBe(near);
  expect(nearestQuake(dots, 26, 10)).toBe(far);
  expect(nearestQuake(dots, 100, 100)).toBeNull();
});

describe("ticks for chosen years", () => {
  const range = (from: number, to: number) => ({
    start: Date.UTC(from, 0, 1) / 1000 - 23_400,
    end: Date.UTC(to + 1, 0, 1) / 1000 - 23_401,
  });
  const texts = (from: number, to: number, width: number) =>
    yearTicks(range(from, to), width, en).map(({ text }) => text);
  it("shows months for one year", () => expect(texts(2020, 2020, 900)).toContain("Jun"));
  it("shows every year when there is room", () =>
    expect(texts(2018, 2021, 600)).toEqual(["2018", "2019", "2020", "2021"]));
  it("shows round years when there is not", () =>
    expect(texts(1950, 1999, 300)).toEqual(["1950", "1960", "1970", "1980", "1990"]));
});
