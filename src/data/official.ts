import { type Earthquake, newestFirst, type Point, type Service } from "../core/earthquake.ts";
import { turn } from "../core/geo.ts";
import { placeNear } from "../core/place.ts";
import type { Region } from "../core/region.ts";
import { type Borders, findZone } from "../core/zone.ts";

/** An earthquake as the service of a country lists it, before we know whether it belongs to the country. */
export type Report = Point & { id: string; magnitude: number; time: number; depth: number | null };

/** Those that belong to the region, newest first, each id once. The place is measured, because every service writes it in its own way. */
export function placeReports(
  reports: readonly Report[],
  source: Service,
  region: Region,
  borders: Borders,
): Earthquake[] {
  const quakes = new Map<string, Earthquake>();
  for (const { id, magnitude, time, depth, ...at } of reports) {
    const point: Point = {
      longitude: Number(turn(at.longitude, region.box.minlongitude).toFixed(3)),
      latitude: Number(at.latitude.toFixed(3)),
    };
    const zone = findZone(point, borders, region.abroadKm);
    if (!zone) continue;
    quakes.set(id, {
      id,
      magnitude: Number(magnitude.toFixed(1)),
      time: Math.round(time),
      ...point,
      depth: depth === null ? null : Math.max(0, Math.round(depth)),
      place: placeNear(point, region.towns),
      felt: 0,
      ...zone,
      source,
    });
  }
  return [...quakes.values()].sort(newestFirst);
}

/** Undefined for an empty text and for words such as "unknown". */
export const toNumber = (text: unknown): number | undefined =>
  typeof text === "string" && text.trim() !== "" && Number.isFinite(Number(text)) ? Number(text) : undefined;

/** The answer of a service, or an error that says which one failed. */
export async function askJson(name: string, url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok) throw new Error(`${name} answered ${response.status}`);
  return response.json();
}
