import type { City } from "./cities.ts";
import type { Point } from "./earthquake.ts";
import { NEAR_KM } from "./filters.ts";
import { distanceKm } from "./geo.ts";

/** Names from before 1989, and a second spelling, that people still type. */
const OTHER_NAMES: Record<string, string> = {
  akyab: "Sittwe",
  bassein: "Pathein",
  magwe: "Magway",
  moulmein: "Mawlamyine",
  naypyitaw: "Naypyidaw",
  pegu: "Bago",
  prome: "Pyay",
  rangoon: "Yangon",
  tavoy: "Dawei",
  thanlyin: "Syriam",
  toungoo: "Taungoo",
};

/** Small letters only, so spaces, accents and capitals do not matter. Burmese vowels are marks, and they stay. */
const simple = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]|[^\p{L}\p{M}]/gu, "");

/** Names that begin with the text come first, then names that contain it. */
export function findTowns(
  towns: readonly City[],
  text: string,
  count: number,
  /** The name in the language of the page. The English name always works too. */
  nameOf: (name: string) => string = (name) => name,
): City[] {
  const wanted = simple(text);
  if (!wanted) return [];
  const namesOf = (name: string) => [simple(name), simple(nameOf(name))];
  const other = Object.entries(OTHER_NAMES).flatMap(([name, today]) => (name.startsWith(wanted) ? today : []));
  const begins = towns.filter(
    ({ name }) => namesOf(name).some((own) => own.startsWith(wanted)) || other.includes(name),
  );
  const contains = towns.filter(
    (town) => !begins.includes(town) && namesOf(town.name).some((own) => own.includes(wanted)),
  );
  return [...begins, ...contains].slice(0, count);
}

/** Null in the open sea and in other empty places. */
export function nearestTown(towns: readonly City[], point: Point): City | null {
  let nearest: City | null = null;
  let distance = NEAR_KM;
  for (const town of towns) {
    const km = distanceKm(town, point);
    if (km < distance) [nearest, distance] = [town, km];
  }
  return nearest;
}
