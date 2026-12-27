import type { City } from "./cities.ts";
import type { Point } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";
import type { Region } from "./region.ts";

const DIRECTIONS: Record<string, string> = {
  N: "north",
  NNE: "north-northeast",
  NE: "northeast",
  ENE: "east-northeast",
  E: "east",
  ESE: "east-southeast",
  SE: "southeast",
  SSE: "south-southeast",
  S: "south",
  SSW: "south-southwest",
  SW: "southwest",
  WSW: "west-southwest",
  W: "west",
  WNW: "west-northwest",
  NW: "northwest",
  NNW: "north-northwest",
};
/** Clockwise from north. */
export const DIRECTION_NAMES = Object.values(DIRECTIONS);
const EIGHT = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];

const SAME_TOWN: Record<string, string> = { "Keng Tung": "Kengtung", "Nay Pyi Taw": "Naypyidaw" };

/**
 * USGS writes one town in several ways: "Wāngjing" and, where the letter got lost, "W?ngjing".
 * Every lost letter so far was an "ā", except in Kēng Tung.
 */
function townName(town: string): string {
  const plain = town.normalize("NFD").replace(/\p{M}/gu, "").replace("K?ng", "Keng").replaceAll("?", "a");
  // A town abroad comes with its country, and USGS has two names for this one.
  const [name = "", ...country] = plain.replace(", Burma (Myanmar)", ", Myanmar").split(", ");
  return [SAME_TOWN[name] ?? name, ...country].join(", ");
}

/** "16 km S of Nyaungdon, Burma (Myanmar)" becomes "16 km south of Nyaungdon". */
export function describePlace(usgsPlace: string | null, point: Point, region: Region): string {
  const match = /^(\d+) km ([NSEW]{1,3}) of (.+)$/.exec(usgsPlace ?? "");
  const direction = match && DIRECTIONS[match[2]!];
  if (!match || !direction) return placeNear(point, region.facts ? region.towns : region.cities);

  const country = region.usgsNames.find((name) => match[3]!.endsWith(`, ${name}`));
  const town = country ? match[3]!.slice(0, -country.length - 2) : match[3]!;
  return `${match[1]} km ${direction} of ${townName(town)}`;
}

/**
 * Measured from the nearest one. Many old records, and the first report of some large earthquakes,
 * name only the country, and TMD writes its places in Thai.
 */
export function placeNear(point: Point, cities: readonly City[]): string {
  let nearest = cities[0]!;
  for (const city of cities) if (distanceKm(city, point) < distanceKm(nearest, point)) nearest = city;

  const km = Math.round(distanceKm(nearest, point));
  if (km <= 20) return `Near ${nearest.name}`;
  const east = (point.longitude - nearest.longitude) * Math.cos((nearest.latitude * Math.PI) / 180);
  const turn = Math.atan2(east, point.latitude - nearest.latitude) / (Math.PI / 4);
  return `${km} km ${EIGHT[(Math.round(turn) + 8) % 8]} of ${nearest.name}`;
}

export type Place = { town: string; km: number; direction: string } | { town: string; km: 0; direction: null };

/** Takes a description apart again, for other languages. */
export function readPlace(place: string): Place {
  const match = /^(\d+) km (\S+) of (.+)$/.exec(place);
  return match
    ? { town: match[3]!, km: Number(match[1]), direction: match[2]! }
    : { town: place.replace(/^Near /, ""), km: 0, direction: null };
}
