import { expect, it } from "vitest";
import { distanceKm } from "../core/geo.ts";
import { median } from "../core/algorithms/quick-select.ts";
import { saved } from "./load-earthquakes.ts";
import { TOWNS } from "./towns.ts";

it("has each town once", () => expect(new Set(TOWNS.map(({ name }) => name)).size).toBe(TOWNS.length));

it.each(TOWNS.map((town) => [town.name, town] as const))("%s is where USGS says", (name, town) => {
  const differences = saved.flatMap((quake) => {
    const match = /^(\d+) km \S+ of (.+)$/.exec(quake.place);
    return match?.[2] === name ? Math.abs(distanceKm(quake, town) - Number(match[1])) : [];
  });
  if (differences.length > 0) expect(median(differences)).toBeLessThan(5);
});

it("has no earthquake without a magnitude", () => expect(saved.every(({ magnitude }) => magnitude > 0)).toBe(true));
