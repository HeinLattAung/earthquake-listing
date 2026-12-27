import type { Point, Zone } from "./earthquake.ts";
import { boxDistanceKm, distanceToRingKm, isInRing, type Ring } from "./geo.ts";

export type Borders = { country: Ring[]; neighbours: Ring[] };

/** Shaking from the sea reaches the coast. On 18 May 2026 a magnitude 5.2 was 5 km off the coast near Yangon. */
const OFFSHORE_KM = 100;
/** Both the border data and the position of an earthquake can be wrong by a few kilometres. */
const NEAR_BORDER_KM = 10;

/**
 * Decides by position, not by name. USGS names the nearest town, which is often across the border.
 * Returns null for an earthquake that does not belong to the country.
 */
export function findZone(
  point: Point,
  borders: Borders,
  /** How far behind the border an earthquake still belongs to the region. */
  abroadKm = 0,
): { zone: Zone; nearBorder: boolean } | null {
  const within = (rings: Ring[], km: number) =>
    rings.some((ring) => boxDistanceKm(point, ring) <= km && distanceToRingKm(point, ring) <= km);
  const isIn = (ring: Ring) => boxDistanceKm(point, ring) === 0 && isInRing(point, ring);

  if (borders.country.some(isIn)) {
    return { zone: "inside", nearBorder: within(borders.neighbours, NEAR_BORDER_KM) };
  }
  if (borders.neighbours.some(isIn)) {
    if (abroadKm === 0 || !within(borders.country, abroadKm)) return null;
    return { zone: "abroad", nearBorder: within(borders.country, NEAR_BORDER_KM) };
  }
  return within(borders.country, OFFSHORE_KM) ? { zone: "offshore", nearBorder: false } : null;
}
