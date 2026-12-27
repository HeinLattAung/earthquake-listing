import { type Catalogue } from "./catalogue.ts";
import type { City } from "./cities.ts";
import type { Earthquake, Point } from "./earthquake.ts";
import { distanceKm, distanceToRingKm, isInRing, type Ring } from "./geo.ts";
import { type Period, PERIODS } from "./period.ts";
import type { Region } from "./region.ts";

export const RADII = [50, 100, 200] as const;
export type Radius = (typeof RADII)[number];
export const ORDERS = ["newest", "nearest", "strongest"] as const;
export type Order = (typeof ORDERS)[number];

/** An earthquake and its distance from the chosen place. */
export type Found = { quake: Earthquake; km: number };

/** Newest first, like the catalogue. */
export function findAround(catalogue: Catalogue, point: Point, radius: number): Found[] {
  return catalogue.map((quake) => ({ quake, km: distanceKm(point, quake) })).filter(({ km }) => km <= radius);
}

export const nearestOf = (found: readonly Found[]): Found | null =>
  found.reduce<Found | null>((best, each) => (!best || each.km < best.km ? each : best), null);

export function inOrder(found: readonly Found[], order: Order): readonly Found[] {
  if (order === "nearest") return found.toSorted((a, b) => a.km - b.km);
  if (order === "strongest") return found.toSorted((a, b) => b.quake.magnitude - a.quake.magnitude);
  return found;
}

/** The outline of the country as the plots draw it: "M92.5 21.9L92.6 22Z". */
export function readOutline(path: string): Ring[] {
  return path
    .split("M")
    .filter(Boolean)
    .map((part) => {
      const ring = part
        .replace("Z", "")
        .split("L")
        .map((pair) => pair.trim().split(" ").map(Number) as [number, number]);
      return [...ring, ring[0]!];
    });
}

/** The list has earthquakes in the country and a little around it. Farther away it would look as if nothing happens. */
const COVERED_KM = 100;
export const isCovered = (point: Point, outline: readonly Ring[]) =>
  outline.some((ring) => isInRing(point, ring) || distanceToRingKm(point, ring) <= COVERED_KM);

/** The outline, and the towns without the few abroad that only name an earthquake far out at sea. Worked out once. */
const covered = new Map<string, { outline: readonly Ring[]; towns: readonly City[] }>();
export function coverageOf({ id, land, towns }: Region) {
  let found = covered.get(id);
  if (!found) {
    const outline = readOutline(land);
    found = { outline, towns: towns.filter((town) => isCovered(town, outline)) };
    covered.set(id, found);
  }
  return found;
}

export type NearChoice = { town: City | null; radius: Radius; period: Period; order: Order };

/** From the address of the page. Whatever makes no sense is left out. */
export function readNear(params: URLSearchParams, towns: readonly City[]): NearChoice {
  const town = params.get("near")?.toLowerCase();
  return {
    town: towns.find(({ name }) => name.toLowerCase() === town) ?? null,
    radius: RADII.find((radius) => String(radius) === params.get("within")) ?? 100,
    period: PERIODS.find((period) => period === params.get("period")) ?? "1y",
    order: ORDERS.find((order) => order === params.get("sort")) ?? "newest",
  };
}

/** Never the visitor's own location: a shared link would give it away. */
export function writeNear({ town, radius, period, order }: NearChoice): string {
  const params = new URLSearchParams();
  if (town) params.set("near", town.name);
  if (radius !== 100) params.set("within", String(radius));
  if (period !== "1y") params.set("period", period);
  if (order !== "newest") params.set("sort", order);
  return params.toString();
}
