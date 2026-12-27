import { wordsFor } from "../../words/words.ts";
import { describe, expect, it } from "vitest";
import { FOLLOWED_FOR, nearby } from "../../core/surroundings.ts";
import { DAY } from "../../core/earthquake.ts";
import { layoutLocal, ticksAfter } from "./local-layout.ts";
import { deepestLine, layoutSection } from "./section-layout.ts";
import { MYANMAR_LIST } from "../../regions/myanmar/list.ts";
import { MYANMAR } from "../../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;
const en = wordsFor("en", MYANMAR);

const centre = saved.find((quake) => quake.id === "us7000pn9s")!;
const quakes = nearby(saved, centre);
const now = saved[0]!.time;

describe.each([
  { width: 1296, height: 512 },
  { width: 358, height: 240 },
  { width: 288, height: 199 },
])("around one earthquake, $width wide", (size) => {
  const layout = layoutLocal({ size, centre, quakes, span: { from: "1900" }, now, city: null, region: MYANMAR, t: en });
  const { width: side } = layout.mapWindow!;

  it("puts the earthquake in the middle of its map", () => {
    const { mapX, y } = layout.place(centre);
    expect([mapX, y]).toEqual([side / 2, side / 2]);
  });
  it("keeps every dot inside", () => {
    for (const { x, y } of layout.dots) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(size.width);
      expect(y).toBeGreaterThanOrEqual(-1);
      expect(y).toBeLessThanOrEqual(side + 1);
    }
  });
  it("has dates that do not touch", () => {
    const after = layoutLocal({
      size,
      centre,
      quakes: [centre],
      span: { from: "quake", until: centre.time + FOLLOWED_FOR },
      now,
      city: null,
      region: MYANMAR,
      t: en,
    });
    for (const { ticks } of [layout, after]) {
      expect(ticks.length).toBeGreaterThan(0);
      for (let i = 1; i < ticks.length; i++) expect(ticks[i]!.x - ticks[i - 1]!.x).toBeGreaterThanOrEqual(39);
    }
  });
});

describe("the cut through the ground", () => {
  it("is as deep as it needs to be", () => {
    expect(deepestLine([centre])).toBe(50);
    expect(deepestLine(quakes)).toBe(200);
    expect(deepestLine([{ ...centre, depth: null }])).toBe(50);
  });
  it("uses the same scale down as across", () => {
    const layout = layoutSection({
      size: { width: 600, height: 400 },
      centre: { ...centre, depth: 100 },
      quakes,
      city: null,
      region: MYANMAR,
      t: en,
    });
    const { x, y, ground } = layout.place({ ...centre, depth: 100 });
    expect(x).toBe(300);
    expect(y - ground).toBe(200);
  });
});

describe("ticks after an earthquake", () => {
  it("counts hours first and days later", () => {
    expect(ticksAfter(5 * 3600, 600, en).map((tick) => tick.text)).toEqual([
      "1 hour",
      "2 hours",
      "3 hours",
      "4 hours",
      "5 hours",
    ]);
    expect(ticksAfter(30 * DAY, 120, en).map((tick) => tick.text)).toEqual(["15 days", "30 days"]);
    expect(ticksAfter(60, 600, en)).toEqual([]);
  });
});
