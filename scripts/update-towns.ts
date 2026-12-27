/**
 * Works out where the towns are from the places USGS writes: "16 km south of Nyaungdon".
 * Many earthquakes name the same town, so their distances meet in one point.
 * For the cities of the region the result is less than 5 km from the real position.
 */
import { writeFile } from "node:fs/promises";
import type { Point } from "../src/core/earthquake.ts";
import { distanceKm, KM_PER_DEGREE } from "../src/core/geo.ts";
import { DIRECTION_NAMES } from "../src/core/place.ts";
import { MYANMAR_LIST } from "../src/regions/myanmar/list.ts";
import { MYANMAR } from "../src/regions/myanmar/region.ts";

type Clue = { from: Point; km: number; direction: string };

const clues = new Map<string, Clue[]>();
for (const quake of MYANMAR_LIST.saved) {
  const match = /^(\d+) km (\S+) of (.+)$/.exec(quake.place);
  if (!match) continue;
  const [, km, direction, town] = match as unknown as [string, string, string, string];
  clues.set(town, [...(clues.get(town) ?? []), { from: quake, km: Number(km), direction }]);
}

/** First guess: go back from each earthquake. The closest know best. */
function guess(list: Clue[]): Point {
  let [latitude, longitude, total] = [0, 0, 0];
  for (const { from, km, direction } of list) {
    const angle = (DIRECTION_NAMES.indexOf(direction) * 22.5 + 180) * (Math.PI / 180);
    const weight = 1 / (km + 1) ** 2;
    const perLongitude = KM_PER_DEGREE * Math.cos((from.latitude * Math.PI) / 180);
    latitude += weight * (from.latitude + (km * Math.cos(angle)) / KM_PER_DEGREE);
    longitude += weight * (from.longitude + (km * Math.sin(angle)) / perLongitude);
    total += weight;
  }
  return { latitude: latitude / total, longitude: longitude / total };
}

/** A few places are wrong by a lot, so no single one counts for more than 5 km. */
const mismatch = (point: Point, list: Clue[]) =>
  list.reduce((sum, { from, km }) => sum + Math.min(5, Math.abs(distanceKm(from, point) - km)), 0);

function locate(list: Clue[]): Point {
  let point = guess(list);
  if (list.length < 3) return point;
  for (let step = 0.3; step > 0.002; step /= 1.5) {
    for (let turn = 0; turn < 6; turn++) {
      for (const [up, right] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ] as const) {
        const next = { latitude: point.latitude + up * step, longitude: point.longitude + right * step };
        if (mismatch(next, list) < mismatch(point, list)) point = next;
      }
    }
  }
  return point;
}

const towns = [...clues]
  // One or two distant earthquakes are not enough to know.
  .filter(([, list]) => list.length >= 3 || list.some(({ km }) => km <= 50))
  .map(([name, list]) => ({ name, list, ...locate(list) }))
  // When the clues do not agree, the point is wrong.
  .filter(({ name, list, ...point }) => {
    const average = mismatch(point, list) / list.length;
    if (average > 2) console.log(`Left out ${name}: its distances do not meet`);
    return average <= 2;
  })
  .sort((a, b) => a.name.localeCompare(b.name));

for (const city of MYANMAR.cities) {
  const found = towns.find(({ name }) => name === city.name);
  if (found) console.log(`${city.name}: ${distanceKm(city, found).toFixed(1)} km away from its real position`);
}

const rows = towns
  .filter(({ name }) => !MYANMAR.cities.some((city) => city.name === name))
  .map(({ name, latitude, longitude }) =>
    JSON.stringify({ name, latitude: +latitude.toFixed(2), longitude: +longitude.toFixed(2) }),
  );
await writeFile(new URL("../src/regions/myanmar/towns.json", import.meta.url), `[\n${rows.join(",\n")}\n]\n`);
console.log(`Saved ${rows.length} towns`);
