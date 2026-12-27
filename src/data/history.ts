import type { Earthquake, Service } from "../core/earthquake.ts";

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
  zone: 0 | 1 | 2,
  nearBorder: 0 | 1,
  source?: Service,
];
export type HistoryFile = { savedAt: number; earthquakes: HistoryRow[] };

const ZONES = ["offshore", "inside", "abroad"] as const;

export function toRow(q: Earthquake): HistoryRow {
  const row: HistoryRow = [
    q.id,
    q.magnitude,
    q.time,
    q.longitude,
    q.latitude,
    q.depth,
    q.place,
    q.felt,
    ZONES.indexOf(q.zone) as 0 | 1 | 2,
    q.nearBorder ? 1 : 0,
  ];
  if (q.source) row.push(q.source);
  return row;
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
  zone,
  nearBorder,
  source,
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
    zone: ZONES[zone],
    nearBorder: nearBorder === 1,
    ...(source && { source }),
  };
}
