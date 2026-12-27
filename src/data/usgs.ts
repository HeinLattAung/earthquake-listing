import { type Earthquake, newestFirst, type Point } from "../core/earthquake.ts";
import { turn } from "../core/geo.ts";
import { describePlace } from "../core/place.ts";
import type { Region } from "../core/region.ts";
import { type Borders, findZone } from "../core/zone.ts";

/** Tests replace USGS with prepared answers. The phone app only sees names that begin with EXPO_PUBLIC. */
const USGS =
  process.env.USGS_URL ?? process.env.EXPO_PUBLIC_USGS_URL ?? "https://earthquake.usgs.gov/fdsnws/event/1/query";

/**
 * There is no end time on purpose. A date without a time means midnight at its start,
 * so asking "until today" hides every earthquake of today.
 */
export function usgsUrl({ box }: Partial<Pick<Region, "box">>, from: number, until?: number, least = 0): string {
  const query = new URLSearchParams({
    format: "geojson",
    eventtype: "earthquake",
    orderby: "time",
    ...Object.fromEntries(Object.entries(box ?? {}).map(([name, value]) => [name, String(value)])),
    starttime: new Date(from * 1000).toISOString(),
  });
  if (least > 0) query.set("minmagnitude", String(least));
  if (until !== undefined) query.set("endtime", new Date(until * 1000).toISOString());
  return `${USGS}?${query}`;
}

export const usgsEventUrl = (id: string) => `${USGS}?${new URLSearchParams({ format: "geojson", eventid: id })}`;

/** As USGS lists it: the place in its words, and in no country yet. */
export type RawQuake = Omit<Earthquake, "place" | "zone" | "nearBorder" | "source"> & { place: string | null };

/** Reads a USGS answer and keeps the earthquakes that belong to the region, newest first. */
export const readUsgs = (answer: unknown, region: Region, borders: Borders): Earthquake[] =>
  readAnywhere(answer, region.box.minlongitude).flatMap((quake) => {
    const zone = findZone(quake, borders, region.abroadKm);
    return zone ? { ...quake, place: describePlace(quake.place, quake, region), ...zone } : [];
  });

/** All of them, newest first. Longitudes count from `west` on, for countries on both sides of the date line. */
export function readAnywhere(answer: unknown, west = -180): RawQuake[] {
  if (!isObject(answer) || !Array.isArray(answer.features)) throw new Error("USGS sent an answer without earthquakes");
  if (answer.features.length > 0 && !answer.features.some(isReadable)) throw new Error("USGS changed its format");
  return answer.features.flatMap((feature) => readFeature(feature, west) ?? []).sort(newestFirst);
}

function readFeature(feature: unknown, west: number): RawQuake | null {
  if (!isReadable(feature)) return null;
  const { id, properties, geometry } = feature;
  const [longitude, latitude, depth] = geometry.coordinates;
  // About 200 old records have no magnitude, and 121 from 2003 to 2008 say 0, which here means not measured.
  // They cannot be drawn or compared.
  if (!isNumber(properties.mag) || properties.mag === 0) return null;

  const point: Point = { longitude: round(turn(longitude, west), 3), latitude: round(latitude, 3) };
  return {
    id,
    magnitude: round(properties.mag, 1),
    time: Math.round(properties.time / 1000),
    ...point,
    depth: isNumber(depth) ? Math.max(0, Math.round(depth)) : null,
    place: typeof properties.place === "string" ? properties.place : null,
    felt: isNumber(properties.felt) ? properties.felt : 0,
  };
}

type Readable = {
  id: string;
  properties: Record<string, unknown> & { time: number };
  geometry: { coordinates: [number, number, unknown?] };
};

function isReadable(feature: unknown): feature is Readable {
  if (!isObject(feature) || typeof feature.id !== "string") return false;
  const { properties, geometry } = feature;
  if (!isObject(properties) || !isNumber(properties.time) || !isObject(geometry)) return false;
  const { coordinates } = geometry;
  return Array.isArray(coordinates) && isNumber(coordinates[0]) && isNumber(coordinates[1]);
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const round = (value: number, digits: number) => Number(value.toFixed(digits));
