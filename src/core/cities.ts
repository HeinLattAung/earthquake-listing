import type { Point } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";
import type { Region } from "./region.ts";

/** A city or a small town. The English name is its id. */
export type City = Point & { name: string };

/** The cities to name around a place. In a large country the famous ones are too far away, so there are nearer towns. */
export function citiesNear({ cities, towns, facts }: Region, point: Point): readonly City[] {
  // Myanmar and Thailand have a list made by hand, and their towns are not in order.
  if (!facts) return cities;
  const chosen: City[] = [];
  // The largest first, and none that is nearly the same place.
  for (const town of towns) {
    if (chosen.length === 8) break;
    if (distanceKm(town, point) < 300 && chosen.every((other) => distanceKm(town, other) > 25)) chosen.push(town);
  }
  return [...chosen, ...cities.filter((city) => !chosen.includes(city))];
}
