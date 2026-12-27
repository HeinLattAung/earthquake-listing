import { type Ring, turnRing } from "../core/geo.ts";
import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";

/** A country on its own. Its neighbours are files like this one. */
export type BordersFile = { country: Ring[]; neighbours: string[] };

/** Puts a country and its neighbours together, without what is too far away to matter. */
export function bordersFrom(
  file: BordersFile,
  { box }: Pick<Region, "box">,
  neighbours: readonly BordersFile[],
): Borders {
  const west = box.minlongitude;
  return {
    country: file.country.map((ring) => turnRing(ring, west)),
    neighbours: neighbours.flatMap(({ country }) =>
      country
        .map((ring) => turnRing(ring, west))
        .filter(
          (ring) =>
            ring.some(([x]) => x >= west) &&
            ring.some(([x]) => x <= box.maxlongitude) &&
            ring.some(([, y]) => y >= box.minlatitude) &&
            ring.some(([, y]) => y <= box.maxlatitude),
        ),
    ),
  };
}
