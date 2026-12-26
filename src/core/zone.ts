import type { Point, Zone } from "./earthquake.ts";
import { distanceToRingKm, isInRing, type Ring } from "./geo.ts";

export type Borders = { myanmar: Ring[]; neighbours: Ring[] };

/** Shaking from the sea reaches the coast. On 18 May 2026 a magnitude 5.2 was 5 km off the coast near Yangon. */
const OFFSHORE_KM = 100;
/** Both the border data and the position of an earthquake can be wrong by a few kilometres. */
const NEAR_BORDER_KM = 10;

/**
 * Decides by position, not by name. USGS names the nearest town, which is often across the border.
 * Returns null for an earthquake that does not belong to Myanmar.
 */
export function findZone(point: Point, borders: Borders): { zone: Zone; nearBorder: boolean } | null {
  const within = (rings: Ring[], km: number) => rings.some((ring) => distanceToRingKm(point, ring) <= km);

  if (borders.myanmar.some((ring) => isInRing(point, ring))) {
    return { zone: "inside", nearBorder: within(borders.neighbours, NEAR_BORDER_KM) };
  }
  if (borders.neighbours.some((ring) => isInRing(point, ring))) return null;
  return within(borders.myanmar, OFFSHORE_KM) ? { zone: "offshore", nearBorder: false } : null;
}
