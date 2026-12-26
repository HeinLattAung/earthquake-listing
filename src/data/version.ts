import type { Catalogue } from "../core/catalogue.ts";

/** Changes when an earthquake is added, removed or corrected near the top of the list. */
export function versionOf(catalogue: Catalogue): string {
  const newest = catalogue.slice(0, 20).map(({ id, magnitude, place }) => [id, magnitude, place].join());
  return [catalogue.length, ...newest].join(";");
}
