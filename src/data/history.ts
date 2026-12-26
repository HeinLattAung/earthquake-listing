import type { Earthquake } from "../core/earthquake.ts";

/** One earthquake as a short list, which keeps the file small. */
export type HistoryRow = [
  id: string,
  magnitude: number,
  time: number,
  longitude: number,
  latitude: number,
  depth: number | null,
  place: string,
  felt: number,
  isInside: 0 | 1,
  nearBorder: 0 | 1,
];
export type HistoryFile = { savedAt: number; earthquakes: HistoryRow[] };

export function toRow(q: Earthquake): HistoryRow {
  return [
    q.id,
    q.magnitude,
    q.time,
    q.longitude,
    q.latitude,
    q.depth,
    q.place,
    q.felt,
    q.zone === "inside" ? 1 : 0,
    q.nearBorder ? 1 : 0,
  ];
}

export function fromRow([
  id,
  magnitude,
  time,
  longitude,
  latitude,
  depth,
  place,
  felt,
  isInside,
  nearBorder,
]: HistoryRow): Earthquake {
  return {
    id,
    magnitude,
    time,
    longitude,
    latitude,
    depth,
    place,
    felt,
    zone: isInside ? "inside" : "offshore",
    nearBorder: nearBorder === 1,
  };
}
