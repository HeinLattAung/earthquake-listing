// Writes src/data/history.json: every earthquake since 1900. Run: npm run update-history
import { readFile, writeFile } from "node:fs/promises";
import { type Earthquake, newestFirst } from "../src/core/earthquake.ts";
import type { Borders } from "../src/core/zone.ts";
import { type HistoryFile, toRow } from "../src/data/history.ts";
import { readUsgs, usgsUrl } from "../src/data/usgs.ts";

const file = (name: string) => new URL(`../src/data/${name}`, import.meta.url);
const borders = JSON.parse(await readFile(file("borders.json"), "utf8")) as Borders;
const savedAt = Math.floor(Date.now() / 1000);

// In parts, because USGS sends at most 20,000 earthquakes and is slow with long periods.
const edges = [1900, 1980, 2000, 2015].map((year) => Date.UTC(year, 0, 1) / 1000);
const parts = await Promise.all(
  edges.map(async (from, i) => {
    const response = await fetch(usgsUrl(from, edges[i + 1]));
    if (!response.ok) throw new Error(`USGS answered ${response.status}`);
    return readUsgs(await response.json(), borders);
  }),
);
const byId = new Map<string, Earthquake>(parts.flat().map((quake) => [quake.id, quake]));
const history: HistoryFile = { savedAt, earthquakes: [...byId.values()].sort(newestFirst).map(toRow) };

// One earthquake per line, so git shows what changed.
const rows = history.earthquakes.map((row) => JSON.stringify(row)).join(",\n");
await writeFile(file("history.json"), `{"savedAt":${savedAt},"earthquakes":[\n${rows}\n]}\n`);
console.log(`Saved ${history.earthquakes.length} earthquakes`);
