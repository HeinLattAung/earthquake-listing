// Writes what the notification server knows about each country. It has 10 milliseconds and no room for the borders.
// Run it after update-world.ts: node scripts/update-areas.ts
import { readdir, readFile, writeFile } from "node:fs/promises";
import type { Ring } from "../src/core/geo.ts";
import type { Region } from "../src/core/region.ts";
import type { BordersFile } from "../src/data/borders.ts";
import { THAILAND } from "../src/regions/thailand/region.ts";

const WORLD = "src/regions/world";
const TARGET = "server/src/world";
const ROWS_PER_DEGREE = 10;
/**
 * The list of a country has everything up to 100 km around it. A row here is 11 km high, and an earthquake can be
 * at its edge. So this is a little less, and whatever is inside is really in the list.
 */
const AROUND_KM = 93;
const DIAMETER = 12_742;
const RADIANS = Math.PI / 180;
const middleOf = (row: number) => (row + 0.5) / ROWS_PER_DEGREE - 90;

type Run = [west: number, east: number];

function join(runs: Run[]): Run[] {
  const joined: Run[] = [];
  for (const [west, east] of runs.sort((a, b) => a[0] - b[0])) {
    const last = joined.at(-1);
    if (last && west <= last[1]) last[1] = Math.max(last[1], east);
    else joined.push([west, east]);
  }
  return joined;
}

/** For each row from south to north, from where to where the country and its surroundings go. */
function areaOf(rings: readonly Ring[]): Map<number, Run[]> {
  const rows = new Map<number, Run[]>();
  const add = (row: number, west: number, east: number) => {
    let runs = rows.get(row);
    if (!runs) rows.set(row, (runs = []));
    if (east - west >= 360) runs.push([-180, 180]);
    else if (west < -180) runs.push([west + 360, 180], [-180, east]);
    else if (east > 180) runs.push([west, 180], [-180, east - 360]);
    else runs.push([west, east]);
    if (runs.length > 4000) rows.set(row, join(runs));
  };

  const reach = AROUND_KM / 111;
  const around = ([longitude, latitude]: [number, number]) => {
    const first = Math.max(0, Math.ceil((latitude - reach + 90) * ROWS_PER_DEGREE - 0.5));
    for (let row = first; row < 180 * ROWS_PER_DEGREE && middleOf(row) <= latitude + reach; row++) {
      const other = middleOf(row);
      const left = Math.sin(AROUND_KM / DIAMETER) ** 2 - Math.sin(((other - latitude) * RADIANS) / 2) ** 2;
      if (left <= 0) continue;
      const part = left / (Math.cos(latitude * RADIANS) * Math.cos(other * RADIANS));
      const width = part >= 1 ? 180 : (2 * Math.asin(Math.sqrt(part))) / RADIANS;
      add(row, longitude - width, longitude + width);
    }
  };

  for (const ring of rings) {
    const crossings = new Map<number, number[]>();
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]!;
      const [bx, by] = ring[i]!;
      // A point every 4 km.
      const steps = Math.max(1, Math.ceil((Math.hypot((bx - ax) * Math.cos(ay * RADIANS), by - ay) * 111) / 4));
      for (let step = 0; step < steps; step++) {
        around([ax + ((bx - ax) * step) / steps, ay + ((by - ay) * step) / steps]);
      }
      const [low, high] = ay < by ? [ay, by] : [by, ay];
      for (let row = Math.ceil((low + 90) * ROWS_PER_DEGREE - 0.5); middleOf(row) < high; row++) {
        const y = middleOf(row);
        if (y < low) continue;
        const list = crossings.get(row) ?? [];
        list.push(((bx - ax) * (y - ay)) / (by - ay) + ax);
        crossings.set(row, list);
      }
    }
    for (const [row, xs] of crossings) {
      xs.sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i += 2) add(row, xs[i - 1]!, xs[i]!);
    }
  }
  return new Map([...rows].map(([row, runs]) => [row, join(runs)]));
}

const readJson = async <T>(path: string) => JSON.parse(await readFile(path, "utf8")) as T;
const ids = (await readdir(`${WORLD}/countries`)).map((file) => file.replace(".json", "")).sort();

// The borders of Myanmar are used as they are, because its list ends at the border.
const areas: string[][] = Array.from({ length: 180 * ROWS_PER_DEGREE }, () => []);
for (const id of [...ids, "th"]) {
  const { country } = await readJson<BordersFile>(`${WORLD}/borders/${id}.json`);
  for (const [row, runs] of areaOf(country)) {
    // Rounded to the inside.
    const ends = runs.flatMap(([west, east]) => [Math.ceil(west * 100) / 100, Math.floor(east * 100) / 100]);
    areas[row]!.push([id, ...ends].join(" "));
  }
}
const rows = areas.map((row) => row.sort().join(";"));
await writeFile(`${TARGET}/areas.json`, `[\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]\n`);

const regions = await Promise.all(ids.map((id) => readJson<Region>(`${WORLD}/countries/${id}.json`)));
const countries = [...regions, THAILAND].map(
  ({ id, timeZone, hoursAhead, box, abroadKm, sources, usgsNames, facts, least, lately }) =>
    JSON.stringify({ id, timeZone, hoursAhead, box, abroadKm, sources, usgsNames, facts, least, lately }),
);
await writeFile(`${TARGET}/countries.json`, `[\n${countries.join(",\n")}\n]\n`);
