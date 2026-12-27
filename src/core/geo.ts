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

type Box = { west: number; east: number; south: number; north: number };
const boxes = new WeakMap<Ring, Box>();

function boxOf(ring: Ring): Box {
  let box = boxes.get(ring);
  if (!box) {
    box = { west: Infinity, east: -Infinity, south: Infinity, north: -Infinity };
    for (const [x, y] of ring) {
      box.west = Math.min(box.west, x);
      box.east = Math.max(box.east, x);
      box.south = Math.min(box.south, y);
      box.north = Math.max(box.north, y);
    }
    boxes.set(ring, box);
  }
  return box;
}

/** Never more than the distance to the ring, and 0 inside of its box. Quick, so most of a thousand islands can be left out. */
export function boxDistanceKm({ longitude, latitude }: Point, ring: Ring): number {
  const { west, east, south, north } = boxOf(ring);
  const x = Math.max(west - longitude, 0, longitude - east) * Math.cos(latitude * RADIANS);
  const y = Math.max(south - latitude, 0, latitude - north);
  return Math.hypot(x, y) * KM_PER_DEGREE;
}

/** Longitudes that go on beyond 180 for a country that begins at `west`, so the date line does not cut it in two. */
export const turn = (longitude: number, west: number) => (longitude < west ? longitude + 360 : longitude);

/** Natural Earth cuts every shape at the date line, so all points of a ring are on one side. */
export function turnRing(ring: Ring, west: number): Ring {
  return ring.every(([x]) => x < west) ? ring.map(([x, y]) => [x + 360, y]) : ring;
}

/** Sutherland-Hodgman: the part of a ring inside a box. */
export function clip(ring: Ring, box: Box): Ring {
  const cut = (
    points: Ring,
    isIn: (p: Ring[number]) => boolean,
    cross: (a: Ring[number], b: Ring[number]) => Ring[number],
  ) =>
    points.flatMap((point, i) => {
      const before = points.at(i - 1)!;
      const crossing = isIn(point) === isIn(before) ? [] : [cross(before, point)];
      return isIn(point) ? [...crossing, point] : crossing;
    });
  const atX =
    (x: number) =>
    (a: Ring[number], b: Ring[number]): Ring[number] => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
  const atY =
    (y: number) =>
    (a: Ring[number], b: Ring[number]): Ring[number] => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];
  let points = ring.slice(0, -1);
  points = cut(points, ([x]) => x >= box.west, atX(box.west));
  points = cut(points, ([x]) => x <= box.east, atX(box.east));
  points = cut(points, ([, y]) => y >= box.south, atY(box.south));
  points = cut(points, ([, y]) => y <= box.north, atY(box.north));
  return points.length > 0 ? [...points, points[0]!] : [];
}
