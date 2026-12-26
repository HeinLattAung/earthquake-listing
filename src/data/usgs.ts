import { type Earthquake, newestFirst, type Point } from "../core/earthquake.ts";
import { describePlace } from "../core/place.ts";
import { type Borders, findZone } from "../core/zone.ts";

/** A box around the country and 100 km of sea. The exact shape is checked afterwards. */
const BOX = { minlatitude: "8.5", maxlatitude: "29", minlongitude: "91", maxlongitude: "102" };

/** The browser tests replace USGS with prepared answers. */
const USGS = process.env.USGS_URL ?? "https://earthquake.usgs.gov/fdsnws/event/1/query";

/**
 * There is no end time on purpose. A date without a time means midnight at its start,
 * so asking "until today" hides every earthquake of today.
 */
export function usgsUrl(from: number, until?: number): string {
  const query = new URLSearchParams({
    format: "geojson",
    eventtype: "earthquake",
    orderby: "time",
    ...BOX,
    starttime: new Date(from * 1000).toISOString(),
  });
  if (until !== undefined) query.set("endtime", new Date(until * 1000).toISOString());
  return `${USGS}?${query}`;
}

export const usgsEventUrl = (id: string) => `${USGS}?${new URLSearchParams({ format: "geojson", eventid: id })}`;

/** Reads a USGS answer and keeps the earthquakes that belong to Myanmar, newest first. */
export function readUsgs(answer: unknown, borders: Borders): Earthquake[] {
  if (!isObject(answer) || !Array.isArray(answer.features)) throw new Error("USGS sent an answer without earthquakes");
  const quakes: Earthquake[] = [];
  for (const feature of answer.features) {
    const quake = readFeature(feature, borders);
    if (quake) quakes.push(quake);
  }
  if (answer.features.length > 0 && !answer.features.some(isReadable)) throw new Error("USGS changed its format");
  return quakes.sort(newestFirst);
}

function readFeature(feature: unknown, borders: Borders): Earthquake | null {
  if (!isReadable(feature)) return null;
  const { id, properties, geometry } = feature;
  const [longitude, latitude, depth] = geometry.coordinates;
  // About 200 old records have no magnitude, and 121 from 2003 to 2008 say 0, which here means not measured.
  // They cannot be drawn or compared.
  if (!isNumber(properties.mag) || properties.mag === 0) return null;

  const point: Point = { longitude: round(longitude, 3), latitude: round(latitude, 3) };
  const zone = findZone(point, borders);
  return (
    zone && {
      id,
      magnitude: round(properties.mag, 1),
      time: Math.round(properties.time / 1000),
      ...point,
      depth: isNumber(depth) ? Math.max(0, Math.round(depth)) : null,
      place: describePlace(typeof properties.place === "string" ? properties.place : null, point),
      felt: isNumber(properties.felt) ? properties.felt : 0,
      ...zone,
    }
  );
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
