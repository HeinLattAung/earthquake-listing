/**
 * Adds what GeoNet lists to the saved earthquakes of New Zealand, from the time on when weaker ones are listed.
 * Run it after update-world-history.ts, which only knows USGS: node scripts/update-geonet.ts
 */
import { readFile, writeFile } from "node:fs/promises";
import { newestFirst } from "../src/core/earthquake.ts";
import type { Region } from "../src/core/region.ts";
import { type BordersFile, bordersFrom } from "../src/data/borders.ts";
import { geonetUrl, readGeonet } from "../src/data/geonet.ts";
import { fromRow, type HistoryFile, toRow } from "../src/data/history.ts";

const world = new URL("../src/regions/world/", import.meta.url);
const read = async <T>(name: string) => JSON.parse(await readFile(new URL(name, world), "utf8")) as T;
const region = await read<Region>("countries/nz.json");
const file = await read<BordersFile>("borders/nz.json");
const neighbours = await Promise.all(file.neighbours.map((id) => read<BordersFile>(`borders/${id}.json`)));
const { savedAt, earthquakes } = await read<HistoryFile>("history/nz.json");

const { from } = region.lately!;
// USGS and GeoNet have to end at the same time.
const response = await fetch(geonetUrl(region, from, savedAt));
if (!response.ok) throw new Error(`GeoNet answered ${response.status}`);
const { quakes } = readGeonet(await response.json(), from, region, bordersFrom(file, region, neighbours), savedAt);
const usgs = earthquakes.map(fromRow).filter(({ source }) => !source);
const rows = [...usgs, ...quakes].sort(newestFirst).map((quake) => JSON.stringify(toRow(quake)));
await writeFile(new URL("history/nz.json", world), `{"savedAt":${savedAt},"earthquakes":[\n${rows.join(",\n")}\n]}\n`);
console.log(`Saved ${usgs.length} earthquakes of USGS and ${quakes.length} of GeoNet`);
