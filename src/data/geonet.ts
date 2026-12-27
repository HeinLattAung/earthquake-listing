import { DAY } from "../core/earthquake.ts";
import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { askJson, placeReports, type Report } from "./official.ts";
import type { Answer } from "./source.ts";

const SEARCH = process.env.GEONET_URL ?? "https://quakesearch.geonet.org.nz/geojson";

/** Weaker ones are rarely felt, and there are 20,000 in a year. */
export const GEONET_LEAST = 3;

export function geonetUrl({ box }: Region, from: number, until?: number): string {
  // New Zealand is on both sides of the date line. GeoNet wants the usual numbers there.
  const usual = (longitude: number) => (longitude > 180 ? longitude - 360 : longitude).toFixed(2);
  const time = (seconds: number) => new Date(seconds * 1000).toISOString().slice(0, 19);
  const query = new URLSearchParams({
    bbox: [usual(box.minlongitude), box.minlatitude, usual(box.maxlongitude), box.maxlatitude].join(),
    minmag: String(GEONET_LEAST),
    startdate: time(from),
  });
  if (until !== undefined) query.set("enddate", time(until));
  return `${SEARCH}?${query}`;
}

type Feature = {
  properties: { publicid: string; origintime: string; magnitude: number; depth?: unknown; eventtype?: unknown };
  geometry: { coordinates: [number, number] };
};

/** The others are blasts, mistakes, and what could not be located. */
const EARTHQUAKES: readonly unknown[] = ["earthquake", "outside of network interest", "volcano-tectonic"];
/** Computers list an earthquake first, and people look at it soon. What nobody confirmed for a day was mostly nothing. */
const UNCHECKED_FOR = DAY;

export function readGeonet(answer: unknown, from: number, region: Region, borders: Borders, now: number): Answer {
  const features = (answer as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) throw new Error("GeoNet sent an answer without earthquakes");
  const readable = features.filter(isReadable);
  if (features.length > 0 && readable.length === 0) throw new Error("GeoNet changed its format");
  const reports = readable.flatMap(({ properties, geometry }): Report[] => {
    const { publicid, magnitude, depth, eventtype } = properties;
    const time = Date.parse(properties.origintime) / 1000;
    if (eventtype ? !EARTHQUAKES.includes(eventtype) : now - time > UNCHECKED_FOR) return [];
    const [longitude, latitude] = geometry.coordinates;
    return [{ id: publicid, magnitude, time, longitude, latitude, depth: typeof depth === "number" ? depth : null }];
  });
  return { quakes: placeReports(reports, "geonet", region, borders), from };
}

function isReadable(feature: unknown): feature is Feature {
  const { properties, geometry } = (feature ?? {}) as Partial<Feature>;
  return (
    typeof properties?.publicid === "string" &&
    Number.isFinite(Date.parse(properties.origintime)) &&
    Number.isFinite(properties.magnitude) &&
    Array.isArray(geometry?.coordinates) &&
    geometry.coordinates.slice(0, 2).every(Number.isFinite)
  );
}

export const askGeonet = async (signal: AbortSignal, region: Region, borders: Borders, from: number): Promise<Answer> =>
  readGeonet(await askJson("GeoNet", geonetUrl(region, from), signal), from, region, borders, Date.now() / 1000);
