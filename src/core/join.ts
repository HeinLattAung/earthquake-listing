import type { Catalogue } from "./catalogue.ts";
import { countWhile } from "./algorithms/binary-search.ts";
import { mergeSorted } from "./algorithms/merge.ts";
import { type Earthquake, newestFirst, type Service } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";

/**
 * Two services never agree exactly. This far apart, it can still be the same earthquake. Measured in December 2026
 * against USGS: 33 of TMD were at most 20 seconds and 150 km apart, 27 of JMA 71 seconds and 50 km, 451 of GeoNet
 * 59 seconds and 237 km, mostly in the north, where it has no stations, and 15 of BMKG 5 seconds and 34 km.
 */
const APART: Record<Service, { seconds: number; km: number }> = {
  tmd: { seconds: 30, km: 200 },
  // It gives the time only to the minute.
  jma: { seconds: 90, km: 100 },
  geonet: { seconds: 60, km: 250 },
  bmkg: { seconds: 30, km: 200 },
};

/** The same earthquake in the list of USGS. */
export function findSame(catalogue: Catalogue, quake: Earthquake): Earthquake | undefined {
  if (!quake.source) return undefined;
  const { seconds, km } = APART[quake.source];
  const near = catalogue.slice(
    countWhile(catalogue, (other) => other.time > quake.time + seconds),
    countWhile(catalogue, (other) => other.time >= quake.time - seconds),
  );
  return near.find((other) => distanceKm(other, quake) <= km);
}

/**
 * The list of USGS, and from another service what USGS does not have.
 * Where both know an earthquake, USGS stays: its page has what people felt.
 */
export function joinLists(usgs: Catalogue, other: Catalogue): Catalogue {
  return mergeSorted(
    usgs,
    other.filter((quake) => !findSame(usgs, quake)),
    newestFirst,
  );
}
