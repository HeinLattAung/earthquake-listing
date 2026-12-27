// Every country and territory of Natural Earth and GeoNames, for the two update-world scripts.
import { readFile } from "node:fs/promises";
import { distanceKm, distanceToRingKm, isInRing, type Ring } from "../src/core/geo.ts";
import type { Point } from "../src/core/earthquake.ts";

export type Town = Point & {
  name: string;
  code: string;
  province: string;
  people: number;
  timeZone: string;
  isCapital: boolean;
};
export type Country = { code: string; rings: Ring[]; towns: Town[]; names: string[] };

type Geometry = { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
type Shape = { properties: Record<"ISO_A2_EH" | "ADMIN" | "NAME_LONG" | "FORMAL_EN", string>; geometry: Geometry };

/** Land that belongs to no country here. An earthquake there is not at sea. */
export const NOBODY = "other";
/** These have no permanent residents, or no code of their own in the lists of the world. */
const LEFT_OUT = ["AQ", "HM", "UM", "GS", "TF", "IO"];
/** Shapes without a code that lie inside a country with one. */
const PART_OF: Record<string, string> = {
  "Dhekelia Sovereign Base Area": "CY",
  "Akrotiri Sovereign Base Area": "CY",
  "Northern Cyprus": "CY",
  "Cyprus No Mans Area": "CY",
  Somaliland: "SO",
  "US Naval Base Guantanamo Bay": "CU",
  // Nobody lives there, and it would stretch the map of France to the Pacific.
  "Clipperton Island": NOBODY,
};
/** Natural Earth draws these as one country. GeoNames, like the ISO codes, has them apart. */
const APART: Record<string, string[]> = {
  FR: ["GF", "GP", "MQ", "RE", "YT"],
  NL: ["BQ"],
  NO: ["SJ"],
  AU: ["CX", "CC"],
  NZ: ["TK"],
  // Crimea, as the United Nations see it.
  RU: ["UA"],
};

const round = (value: number) => Number(value.toFixed(3));

export async function readWorld(folder: string): Promise<Map<string, Country>> {
  const [shapes, places] = await Promise.all([
    readFile(`${folder}/ne_10m_admin_0_countries.geojson`, "utf8"),
    readFile(`${folder}/cities1000.txt`, "utf8"),
  ]);
  const provinces = new Map(
    (await readFile(`${folder}/admin1CodesASCII.txt`, "utf8")).split("\n").map((line) => {
      const [code = "", , name = ""] = line.split("\t");
      return [code, name];
    }),
  );
  const towns = new Map<string, Town[]>();
  for (const line of places.split("\n")) {
    const field = line.split("\t");
    const code = field[8];
    // Parts of cities, and places that nobody lives in any more.
    if (!code || !/^(PPL|PPLA\d?|PPLC|PPLG|PPLL|PPLS|STLMT)$/.test(field[7]!)) continue;
    const town = {
      name: field[2]!.replaceAll("`", "'"),
      code,
      province: provinces.get(`${code}.${field[10]}`) ?? "",
      people: Number(field[14]),
      timeZone: field[17]!,
      isCapital: field[7] === "PPLC",
      latitude: Number(field[4]),
      longitude: Number(field[5]),
    };
    towns.set(code, [...(towns.get(code) ?? []), town]);
  }

  const world = new Map<string, Country>();
  const countryOf = (code: string) => {
    let country = world.get(code);
    if (!country) {
      country = { code, rings: [], towns: (towns.get(code) ?? []).sort((a, b) => b.people - a.people), names: [] };
      world.set(code, country);
    }
    return country;
  };
  for (const { properties, geometry } of (JSON.parse(shapes) as { features: Shape[] }).features) {
    const own = properties.ISO_A2_EH;
    const code = PART_OF[properties.ADMIN] ?? (own === "-99" ? NOBODY : own);
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const [outer] of polygons) {
      const ring = outer!.map(([x, y]): Ring[number] => [round(x), round(y)]);
      const other = (APART[code] ?? []).find((part) => {
        // The towns decide. Small islands without a town belong to the nearest one.
        const near = (towns.get(part) ?? []).filter((town) =>
          part === "UA" ? isInRing(town, ring) : distanceToRingKm(town, ring) < 60 || isInRing(town, ring),
        );
        // Ukraine has many towns inside, not one at the edge.
        return near.length > (part === "UA" ? 5 : 0);
      });
      countryOf(other ?? code).rings.push(ring);
    }
    if (own !== "-99") countryOf(code).names.push(properties.ADMIN, properties.NAME_LONG, properties.FORMAL_EN);
  }
  for (const code of LEFT_OUT) {
    countryOf(NOBODY).rings.push(...(world.get(code)?.rings ?? []));
    world.delete(code);
  }
  for (const code of towns.keys()) {
    if (LEFT_OUT.includes(code) || world.has(code)) continue;
    // Too small for the map data: a dot of land around each town.
    const d = 0.02;
    countryOf(code).rings = towns.get(code)!.map(({ longitude: x, latitude: y }) =>
      [
        [x, y + d],
        [x + d, y],
        [x, y - d],
        [x - d, y],
        [x, y + d],
      ].map(([a, b]) => [round(a!), round(b!)]),
    );
  }
  return world;
}

const NAMES: Record<string, string> = {
  CD: "DR Congo",
  CG: "Republic of the Congo",
  HK: "Hong Kong",
  MM: "Myanmar",
  MO: "Macao",
  PS: "Palestine",
};
const english = new Intl.DisplayNames("en", { type: "region" });
/** The usual English names of Unicode, which phones and computers show too. */
export const nameOf = (code: string) => NAMES[code] ?? (code === NOBODY ? "" : english.of(code)!);

/** The address of a country. /my is Burmese. */
export const idOf = (code: string) => (code === "MY" ? "malaysia" : code.toLowerCase());
export const fileOf = (kind: "countries" | "borders" | "history", code: string) =>
  new URL(`../src/regions/world/${kind}/${idOf(code)}.json`, import.meta.url);

/** Where the country begins in the west. Going east from there it may cross the date line. */
export function westOf(rings: readonly Ring[]): number {
  const spans = rings
    .map((ring) => [Math.min(...ring.map(([x]) => x)), Math.max(...ring.map(([x]) => x))] as const)
    .sort(([a], [b]) => a - b);
  let west = spans[0]![0];
  let until = spans[0]![1];
  let widest = west + 360 - Math.max(...spans.map(([, east]) => east));
  for (const [from, to] of spans) {
    if (from - until > widest) [west, widest] = [from, from - until];
    until = Math.max(until, to);
  }
  return west;
}

export const farApart = (a: Point, b: Point, km: number) => distanceKm(a, b) > km;
