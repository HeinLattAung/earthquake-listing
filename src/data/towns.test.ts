import { expect, it } from "vitest";
import { distanceKm } from "../core/geo.ts";
import { median } from "../core/algorithms/quick-select.ts";
import { MYANMAR_LIST } from "../regions/myanmar/list.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;

it("has each town once", () => expect(new Set(MYANMAR.towns.map(({ name }) => name)).size).toBe(MYANMAR.towns.length));

it.each(MYANMAR.towns.map((town) => [town.name, town] as const))("%s is where USGS says", (name, town) => {
  const differences = saved.flatMap((quake) => {
    const match = /^(\d+) km \S+ of (.+)$/.exec(quake.place);
    return match?.[2] === name ? Math.abs(distanceKm(quake, town) - Number(match[1])) : [];
  });
  if (differences.length > 0) expect(median(differences)).toBeLessThan(5);
});

it("has no earthquake without a magnitude", () => expect(saved.every(({ magnitude }) => magnitude > 0)).toBe(true));
