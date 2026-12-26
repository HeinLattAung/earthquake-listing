import type { Point } from "./earthquake.ts";

/** Longitude and latitude pairs. The last pair repeats the first. */
export type Ring = [number, number][];

const RADIANS = Math.PI / 180;
const EARTH_DIAMETER = 12_742;
export const KM_PER_DEGREE = (Math.PI * EARTH_DIAMETER) / 360;

export function distanceKm(a: Point, b: Point): number {
  const h =
    Math.sin(((b.latitude - a.latitude) * RADIANS) / 2) ** 2 +
    Math.cos(a.latitude * RADIANS) *
      Math.cos(b.latitude * RADIANS) *
      Math.sin(((b.longitude - a.longitude) * RADIANS) / 2) ** 2;
  return EARTH_DIAMETER * Math.asin(Math.sqrt(h));
}

/** Counts how often a line going east from the point crosses the ring. */
export function isInRing({ longitude: x, latitude: y }: Point, ring: Ring): boolean {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]!;
    const [bx, by] = ring[i]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Distance to the nearest edge. Flat geometry around the point: good for the short distances used here. */
export function distanceToRingKm({ longitude, latitude }: Point, ring: Ring): number {
  const perLongitude = KM_PER_DEGREE * Math.cos(latitude * RADIANS);
  let nearest = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const ax = (ring[i - 1]![0] - longitude) * perLongitude;
    const ay = (ring[i - 1]![1] - latitude) * KM_PER_DEGREE;
    const dx = (ring[i]![0] - longitude) * perLongitude - ax;
    const dy = (ring[i]![1] - latitude) * KM_PER_DEGREE - ay;
    const length = dx * dx + dy * dy;
    const along = length === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / length));
    nearest = Math.min(nearest, Math.hypot(ax + along * dx, ay + along * dy));
  }
  return nearest;
}
