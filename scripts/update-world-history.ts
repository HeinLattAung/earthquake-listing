/**
 * Writes the earthquakes since 1900 of every country, and index.json with the list of all countries.
 * Run update-world.ts first. Then: node scripts/update-world-history.ts <folder>
 * The folder needs the same files. What USGS sends is kept there too, because it takes some minutes.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { strongest } from "../src/core/catalogue.ts";
import { DAY, type Earthquake, newestFirst } from "../src/core/earthquake.ts";
import { boxDistanceKm, isInRing } from "../src/core/geo.ts";
import type { Region } from "../src/core/region.ts";
import { fromRow, type HistoryFile, toRow } from "../src/data/history.ts";
import { readUsgs, usgsUrl } from "../src/data/usgs.ts";
import { bordersFrom, type BordersFile } from "../src/data/borders.ts";
import { fileOf, nameOf, readWorld } from "./world.ts";

const folder = process.argv[2]!;
const cache = `${folder}/usgs`;
await mkdir(cache, { recursive: true });

/** So many fit on a page and in a file. */
const MOST = 3000;
const MOST_LATELY = 1000;
/** USGS sends at most 20,000. */
const LIMIT = 20_000;
const STEPS = [0, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5];
/** From here on the list of the whole world is complete enough to use it for a country. */
const WORLD = 4.5;
const WORLD_LATELY = 2.5;

type Feature = {
  id: string;
  properties: { mag: number | null; time: number; place: string | null; felt: number | null };
  geometry: { coordinates: number[] };
};

const savedFile = `${cache}/started.json`;
const now: number = existsSync(savedFile)
  ? (JSON.parse(await readFile(savedFile, "utf8")) as number)
  : Math.floor(Date.now() / 1000);
await writeFile(savedFile, String(now));
const lately = now - 365 * DAY;

/** Null when it is more than USGS sends at once. */
async function ask(name: string, url: string): Promise<Feature[] | null> {
  const file = `${cache}/${name}.json`;
  if (existsSync(file)) return JSON.parse(await readFile(file, "utf8")) as Feature[] | null;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(180_000) }).catch(() => null);
    let features: Feature[] | null = null;
    if (response?.ok) {
      features = ((await response.json()) as { features: Feature[] }).features.map((feature) => {
        const { mag, time, place, felt } = feature.properties;
        return {
          id: feature.id,
          properties: { mag, time, place, felt },
          geometry: { coordinates: feature.geometry.coordinates },
        };
      });
    } else if (response?.status !== 400) {
      if (attempt === 4) throw new Error(`USGS answered ${response?.status ?? "nothing"} for ${name}`);
      await new Promise((resolve) => setTimeout(resolve, 5000 * (attempt + 1)));
      continue;
    }
    await writeFile(file, JSON.stringify(features));
    return features;
  }
}

const WHOLE = { minlatitude: -90, maxlatitude: 90, minlongitude: -180, maxlongitude: 180 };
async function askWorld(from: number, until: number, least: number): Promise<Feature[]> {
  const found = await ask(`world-${from}-${least}`, usgsUrl({ box: WHOLE }, from, until, least));
  if (found) return found;
  const middle = Math.floor((from + until) / 2);
  return [...(await askWorld(from, middle, least)), ...(await askWorld(middle, until, least))];
}

/** Three at a time, so that USGS has room for others. */
async function inTurn<T, R>(items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  const run = async () => {
    for (let i = next++; i < items.length; i = next++) results[i] = await work(items[i]!);
  };
  await Promise.all([run(), run(), run()]);
  return results;
}

const years = [1900, ...Array.from({ length: 31 }, (_, i) => 1965 + 2 * i)].map((year) => Date.UTC(year, 0) / 1000);
const parts = await inTurn(years, (from) => askWorld(from, years[years.indexOf(from) + 1] ?? now, WORLD));
const recent = await inTurn([0, 1, 2, 3], (i) =>
  askWorld(lately + (i * 365 * DAY) / 4, lately + ((i + 1) * 365 * DAY) / 4, WORLD_LATELY),
);
const everything = [...new Map([...parts.flat(), ...recent.flat()].map((feature) => [feature.id, feature])).values()];
console.log(`${everything.length} earthquakes in the world`);

const world = await readWorld(folder);
const ids = (await readdir(new URL("../src/regions/world/countries/", import.meta.url))).map((name) =>
  name.slice(0, -5),
);
const codes = [...world.keys()].filter((code) =>
  ids.includes(fileOf("countries", code).pathname.split("/").at(-1)!.slice(0, -5)),
);
const bordersFile = async (id: string) =>
  JSON.parse(
    await readFile(new URL(`../src/regions/world/borders/${id}.json`, import.meta.url), "utf8"),
  ) as BordersFile;

const usgsNames = findNames();
type Listed = { id: string; name: string; also: string[]; strongest: { magnitude: number; year: number } | null };
const byHand = await Promise.all([ownFolder("MM", "myanmar"), ownFolder("TH", "th", "thailand")]);
const index = [...(await inTurn(codes, writeCountry)), ...byHand].sort((a, b) => a.name.localeCompare(b.name));
const lines = index.map((country) => JSON.stringify(country)).join(",\n");
await writeFile(new URL("../src/regions/world/index.json", import.meta.url), `[\n${lines}\n]\n`);

async function writeCountry(code: string): Promise<Listed> {
  const region = JSON.parse(await readFile(fileOf("countries", code), "utf8")) as Region;
  region.usgsNames = usgsNames.get(code) ?? [];
  const borders = bordersFrom(await bordersFile(region.id), region, await neighboursOf(region.id));
  const { minlatitude: south, maxlatitude: north, minlongitude: west, maxlongitude: east } = region.box;
  const isNear = ({ geometry }: Feature) => {
    const [x, y] = geometry.coordinates as [number, number];
    return y >= south && y <= north && ((x >= west && x <= east) || x + 360 <= east);
  };
  const read = (features: Feature[]) => (features.length > 0 ? readUsgs({ features }, region, borders) : []);

  let found = read(everything.filter(isNear));
  let complete = WORLD;
  // Where little happens, the small ones since 1900 count too.
  if (found.filter(({ magnitude }) => magnitude >= WORLD).length < MOST / 2) {
    for (const least of STEPS.filter((step) => step < WORLD)) {
      const more = await ask(`${region.id}-${least}`, usgsUrl(region, Date.UTC(1900, 0) / 1000, now, least));
      if (!more) continue;
      if (more.length > LIMIT) throw new Error(`USGS sent ${more.length}`);
      found = [...new Map([...found, ...read(more)].map((quake) => [quake.id, quake])).values()];
      complete = least;
      break;
    }
  }
  delete region.least;
  delete region.lately;
  const count = (least: number, from: number) =>
    found.filter(({ magnitude, time }) => magnitude >= least && time >= from).length;
  const least = STEPS.find((step) => step >= complete && count(step, -Infinity) <= MOST)!;
  const least1y = STEPS.find((step) => step >= Math.min(complete, WORLD_LATELY) && count(step, lately) <= MOST_LATELY)!;
  if (least > 0) region.least = least;
  if (least1y < least) region.lately = { least: least1y, from: lately };
  const kept = found
    .filter(({ magnitude, time }) => magnitude >= (time >= lately ? Math.min(least, least1y) : least))
    .sort(newestFirst);
  await writeFile(fileOf("countries", code), JSON.stringify(region) + "\n");
  await writeHistory(code, { savedAt: now, earthquakes: kept.map(toRow) });
  console.log(region.id, kept.length, "from", least, "lately", least1y);
  return listed(region.id, code, kept);
}

/** Myanmar and Thailand have their own folders and update-history.ts. */
async function ownFolder(code: string, id: string, folder = id): Promise<Listed> {
  const file = new URL(`../src/regions/${folder}/history.json`, import.meta.url);
  return listed(id, code, (JSON.parse(await readFile(file, "utf8")) as HistoryFile).earthquakes.map(fromRow));
}

function listed(id: string, code: string, quakes: readonly Earthquake[]): Listed {
  const [top] = strongest(quakes, 1);
  return {
    id,
    name: nameOf(code),
    also: otherNames(code),
    strongest: top ? { magnitude: top.magnitude, year: new Date(top.time * 1000).getUTCFullYear() } : null,
  };
}

/** One earthquake per line, so git shows what changed. */
async function writeHistory(code: string, { savedAt, earthquakes }: HistoryFile) {
  const rows = earthquakes.map((row) => JSON.stringify(row)).join(",\n");
  await writeFile(fileOf("history", code), `{"savedAt":${savedAt},"earthquakes":[\n${rows}\n]}\n`);
}

async function neighboursOf(id: string): Promise<BordersFile[]> {
  return Promise.all((await bordersFile(id)).neighbours.map(bordersFile));
}

/** Everything that people may type: the longer name, the old one, and the code. */
function otherNames(code: string): string[] {
  const { names } = world.get(code)!;
  const old: Record<string, string[]> = {
    CI: ["Ivory Coast"],
    CZ: ["Czech Republic"],
    GB: ["Great Britain", "England", "Scotland", "Wales", "Northern Ireland"],
    KR: ["Korea"],
    MM: ["Burma"],
    NL: ["Holland"],
    TR: ["Turkey"],
    US: ["USA", "America"],
    AE: ["UAE"],
  };
  const plain = nameOf(code);
  return [...new Set([code, ...names, ...(old[code] ?? [])])].filter((name) => name && name !== plain);
}

/** USGS writes "12 km N of Pai, Thailand". Which name belongs to which country follows from where the earthquakes are. */
function findNames(): Map<string, string[]> {
  const byName = new Map<string, Feature[]>();
  for (const feature of everything) {
    const name = /^\d+ km [NSEW]+ of .+, ([^,]+)$/.exec(feature.properties.place ?? "")?.[1];
    if (!name) continue;
    const known = byName.get(name) ?? [];
    if (known.length < 60) known.push(feature);
    byName.set(name, known);
  }
  const found = new Map<string, string[]>();
  for (const [name, features] of byName) {
    const inside = new Map<string, number>();
    for (const { geometry } of features) {
      const [longitude, latitude] = geometry.coordinates as [number, number];
      const point = { longitude, latitude };
      const code = [...world.values()].find(({ rings }) =>
        rings.some((ring) => boxDistanceKm(point, ring) === 0 && isInRing(point, ring)),
      )?.code;
      if (code) inside.set(code, (inside.get(code) ?? 0) + 1);
    }
    const isIts = (code: string) => world.get(code)!.names.includes(name) || nameOf(code) === name;
    const exact = [...world.keys()].find(isIts);
    const most = [...inside].sort((a, b) => b[1] - a[1])[0]?.[0];
    const code = exact ?? most;
    // USGS writes the state there, and "Adak" alone would say less than "Adak, Alaska".
    if (code && code !== "US")
      found.set(
        code,
        [...(found.get(code) ?? []), name].sort((a, b) => b.length - a.length),
      );
  }
  return found;
}
