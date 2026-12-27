import { countWhile } from "./algorithms/binary-search.ts";
import { mergeSorted } from "./algorithms/merge.ts";
import { best } from "./algorithms/priority-queue.ts";
import { median } from "./algorithms/quick-select.ts";
import { type Earthquake, newestFirst } from "./earthquake.ts";

/** Every list of earthquakes in the app is sorted newest first. */
export type Catalogue = readonly Earthquake[];

/**
 * Joins the saved history with live data, which covers everything from `liveFrom` on.
 * USGS corrects, renames and deletes recent earthquakes, so there the live list replaces the saved one.
 */
export function mergeCatalogues(saved: Catalogue, live: Catalogue, liveFrom: number): Catalogue {
  const older = saved.slice(countWhile(saved, (quake) => quake.time >= liveFrom));
  const seen = new Set(live.map((quake) => quake.id));
  // A corrected time can move an earthquake across the edge. Its id still gives it away.
  return mergeSorted(
    live,
    older.filter((quake) => !seen.has(quake.id)),
    newestFirst,
  );
}

/** Earthquakes after `from`, up to and including `until`. */
export function between(catalogue: Catalogue, from: number, until = Infinity): Catalogue {
  return catalogue.slice(
    countWhile(catalogue, (quake) => quake.time > until),
    countWhile(catalogue, (quake) => quake.time > from),
  );
}

export function strongest(catalogue: Catalogue, count: number): Earthquake[] {
  return best(catalogue, count, (a, b) => b.magnitude - a.magnitude || newestFirst(a, b));
}

export function typical(catalogue: Catalogue): { magnitude: number | null; depth: number | null } {
  return {
    magnitude: median(catalogue.map((quake) => quake.magnitude)),
    depth: median(catalogue.flatMap((quake) => quake.depth ?? [])),
  };
}
