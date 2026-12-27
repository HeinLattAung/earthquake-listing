// Writes history.json of a region: every earthquake since 1900. Run: npm run update-history, or with "thailand".
import { readFile, writeFile } from "node:fs/promises";
import { type Earthquake, newestFirst } from "../src/core/earthquake.ts";
import type { Borders } from "../src/core/zone.ts";
import { fromRow, type HistoryFile, toRow } from "../src/data/history.ts";
import { readUsgs, usgsUrl } from "../src/data/usgs.ts";
import { readTmdYear, tmdYearUrl } from "../src/data/tmd.ts";
import { loadRegion } from "../src/regions/load-region.ts";
import { chosenCountry, fileOf } from "./countries.ts";

const id = chosenCountry();
const region = await loadRegion(id === "thailand" ? "th" : id);
const borders = JSON.parse(await readFile(fileOf(id, "borders.json"), "utf8")) as Borders;
const savedAt = Math.floor(Date.now() / 1000);

// In parts, because USGS sends at most 20,000 earthquakes and is slow with long periods.
const edges = [1900, 1980, 2000, 2015].map((year) => Date.UTC(year, 0, 1) / 1000);
const parts = await Promise.all(
  edges.map(async (from, i) => {
    const response = await fetch(usgsUrl(region, from, edges[i + 1]));
    if (!response.ok) throw new Error(`USGS answered ${response.status}`);
    return readUsgs(await response.json(), region, borders);
  }),
);
const found = parts.flat();
if (region.sources.includes("tmd")) found.push(...(await readTmd()));
const byId = new Map<string, Earthquake>(found.map((quake) => [quake.id, quake]));
const history: HistoryFile = { savedAt, earthquakes: [...byId.values()].sort(newestFirst).map(toRow) };

// One earthquake per line, so git shows what changed.
const rows = history.earthquakes.map((row) => JSON.stringify(row)).join(",\n");
await writeFile(fileOf(id, "history.json"), `{"savedAt":${savedAt},"earthquakes":[\n${rows}\n]}\n`);
console.log(`Saved ${history.earthquakes.length} earthquakes`);

/** TMD only gives this year. What was saved in earlier years stays, so run this once in the last days of a year. */
async function readTmd(): Promise<Earthquake[]> {
  const url = tmdYearUrl();
  if (!url) throw new Error("Set TMD_UID and TMD_KEY");
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TMD answered ${response.status}`);
  const { quakes, from } = readTmdYear(await response.json(), region, borders);
  const saved = await readFile(fileOf(id, "history.json"), "utf8").then(
    (text) => (JSON.parse(text) as HistoryFile).earthquakes.map(fromRow),
    () => [],
  );
  return [...saved.filter(({ source, time }) => source === "tmd" && time < from), ...quakes];
}
