import type { Point } from "../../src/core/earthquake.ts";
import type { Region, RegionId } from "../../src/core/region.ts";
import { type Borders, findZone } from "../../src/core/zone.ts";
import myanmarBorders from "../../src/regions/myanmar/borders.json";
import { MYANMAR } from "../../src/regions/myanmar/region.ts";
import areas from "./world/areas.json";
import others from "./world/countries.json";

/** Without towns and maps, which would not fit here. The sentences do not need them. */
const REGIONS: ReadonlyMap<RegionId, Region> = new Map(
  [MYANMAR, ...(others as unknown as Region[])].map((region) => [region.id, { ...region, towns: [], cities: [] }]),
);
export const regionOf = (id: unknown): Region | undefined => (typeof id === "string" ? REGIONS.get(id) : undefined);

const borders = myanmarBorders as unknown as Borders;
const ROWS_PER_DEGREE = 10;

/**
 * The countries whose lists have an earthquake here: "th 97.1 105.9;la 99.8 107.9". scripts/update-areas.ts made
 * the rows, each a tenth of a degree high. Myanmar is exact, because its list ends at the border.
 */
export function countriesAt(point: Point): RegionId[] {
  const row = areas[Math.floor((point.latitude + 90) * ROWS_PER_DEGREE)] ?? "";
  const longitude = ((((point.longitude + 180) % 360) + 360) % 360) - 180;
  const found = row.split(";").flatMap((part) => {
    const [id = "", ...ends] = part.split(" ");
    for (let i = 0; i < ends.length; i += 2) {
      if (longitude >= Number(ends[i]) && longitude <= Number(ends[i + 1])) return id;
    }
    return [];
  });
  return findZone(point, borders, MYANMAR.abroadKm) ? ["myanmar", ...found] : found;
}

/** Whether the site has a page for this earthquake there. In busy countries the list begins at a magnitude. */
export function isListed(id: RegionId, magnitude: number, at: readonly RegionId[]): boolean {
  const { least = 0, lately } = REGIONS.get(id)!;
  return at.includes(id) && magnitude >= (lately?.least ?? least);
}
