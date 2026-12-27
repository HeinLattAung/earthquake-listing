/**
 * Writes the borders, the map, the towns and the clock of every country.
 * Put these three files into a folder first, then run: node scripts/update-world.ts <folder>
 * - ne_10m_admin_0_countries.geojson from github.com/nvkelso/natural-earth-vector (public domain)
 * - cities1000.txt, unpacked, and admin1CodesASCII.txt from download.geonames.org/export/dump (CC BY 4.0)
 */
import { writeFile } from "node:fs/promises";
import { simplify } from "../src/core/algorithms/simplify.ts";
import type { City } from "../src/core/cities.ts";
import type { Service } from "../src/core/earthquake.ts";
import { clip, isInRing, type Ring, turn, turnRing } from "../src/core/geo.ts";
import type { Region } from "../src/core/region.ts";
import { type Country, farApart, fileOf, idOf, nameOf, NOBODY, readWorld, type Town, westOf } from "./world.ts";

const world = await readWorld(process.argv[2]!);
/** They have their own folders. */
const BY_HAND = ["MM", "TH"];
/** Asked next to USGS. */
const SERVICES: Record<string, Service> = { JP: "jma", NZ: "geonet", ID: "bmkg" };
const KM_PER_DEGREE = 111.2;
/** Earthquakes up to 100 km away belong to the country. */
const MARGIN = 1;
/** The surroundings of an earthquake at the edge reach farther than the map. */
const BEYOND = 2;
const LARGEST = 450;
const MAX_TOWNS = 700;
/** Nobody should have to look farther for a town. */
const EMPTY_KM = 60;

const boxOf = (rings: readonly Ring[]) => {
  const points = rings.flat();
  let [west, east, south, north] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y] of points) {
    [west, east] = [Math.min(west, x), Math.max(east, x)];
    [south, north] = [Math.min(south, y), Math.max(north, y)];
  }
  return { west, east, south, north };
};
type Box = ReturnType<typeof boxOf>;
const overlap = (a: Box, b: Box) => a.west < b.east && b.west < a.east && a.south < b.north && b.south < a.north;
const to2 = (value: number) => Number(value.toFixed(2));
const boxes = new Map([...world].map(([code, { rings }]) => [code, rings.map((ring) => boxOf([ring]))]));

let total = 0;
for (const country of world.values()) {
  const { code, rings, towns } = country;
  const west = westOf(rings);
  const own = rings.map((ring) => turnRing(ring, west));
  const land = boxOf(own);
  const longitude = Math.max(0.1, Math.cos((((land.north + land.south) / 2) * Math.PI) / 180));
  // Longitudes are closest together where it is farthest from the equator.
  const narrowest = Math.max(0.1, Math.cos((Math.max(Math.abs(land.north), Math.abs(land.south)) * Math.PI) / 180));
  const box: Box = {
    west: land.west - MARGIN / narrowest,
    east: land.east + MARGIN / narrowest,
    south: Math.max(-89, land.south - MARGIN),
    north: Math.min(89, land.north + MARGIN),
  };
  const wide: Box = {
    west: box.west - BEYOND / narrowest,
    east: box.east + BEYOND / narrowest,
    south: box.south - BEYOND,
    north: box.north + BEYOND,
  };

  const around = [...world.values()].flatMap((other) => {
    if (other === country) return [];
    const near = other.rings
      .filter((_, i) => {
        const at = boxes.get(other.code)![i]!;
        return [-360, 0, 360].some((by) => overlap({ ...at, west: at.west + by, east: at.east + by }, wide));
      })
      .map((ring) => turnRing(ring, wide.west));
    return near.length > 0 ? [{ code: other.code, near }] : [];
  });
  const neighbours = around.map((other) => other.code);
  const file = { country: rings, neighbours: neighbours.map(idOf) };
  await writeFile(fileOf("borders", code), JSON.stringify(file) + "\n");
  if (code === NOBODY || BY_HAND.includes(code)) continue;
  if (towns.length === 0) throw new Error(`No town in ${code}`);

  const extent = Math.max((box.east - box.west) * longitude, box.north - box.south);
  const listed = nameTowns(country).map(({ name, latitude, longitude }) => ({
    name,
    latitude,
    longitude: to2(turn(longitude, box.west)),
  }));
  const cities = chooseCities(capitalFirst(country, listed), extent);
  const clock = clockOf(towns, nameOf(code));
  const mapped = { north: to2(box.north), south: to2(box.south), west: to2(box.west), east: to2(box.east) };
  // Room for 296 by 502 pixels, in the middle.
  const scale = Math.min(502 / (land.north - land.south + 0.1), 296 / ((land.east - land.west + 0.1) * longitude), 700);
  const region: Omit<Region, "least" | "lately"> = {
    id: idOf(code),
    timeZone: clock.timeZone,
    hoursAhead: clock.hoursAhead,
    box: { minlatitude: mapped.south, maxlatitude: mapped.north, minlongitude: mapped.west, maxlongitude: mapped.east },
    abroadKm: 100,
    sources: ["usgs", ...(SERVICES[code] ? [SERVICES[code]] : [])],
    usgsNames: [],
    facts: { name: nameOf(code), clock: clock.name, town: exampleOf(listed, cities) },
    cities,
    towns: listed,
    land: drawn(own, extent, 90, towns, box),
    around: drawn(
      around.flatMap(({ near }) => near.map((ring) => clip(ring, wide))),
      extent,
      60,
    ),
    map: {
      ...mapped,
      longitude: Number(longitude.toFixed(3)),
      timelineEnds: to2(box.south + (box.north - box.south) * 0.02),
      cities: cities.map(({ name }) => name),
    },
    share: {
      north: to2((land.north + land.south) / 2 + 270 / scale),
      west: to2((land.west + land.east) / 2 - 128 / (scale * longitude)),
      scale: Number(scale.toFixed(2)),
    },
  };
  const text = JSON.stringify(region) + "\n";
  total += text.length;
  await writeFile(fileOf("countries", code), text);
}
console.log(`${world.size} countries, ${Math.round(total / 1e6)} MB`);

/** The largest first. A name that several towns share gets its province, so that it is enough to find the right one. */
function nameTowns({ towns }: Country): (City & Pick<Town, "people" | "timeZone">)[] {
  const chosen = towns.slice(0, LARGEST);
  for (const town of towns.slice(LARGEST)) {
    if (chosen.length === MAX_TOWNS) break;
    if (chosen.every((other) => farApart(town, other, EMPTY_KM))) chosen.push(town);
  }
  const count = new Map<string, number>();
  for (const { name } of chosen) count.set(name, (count.get(name) ?? 0) + 1);
  const seen = new Set<string>();
  return chosen.flatMap(({ name, province, people, timeZone, latitude, longitude }) => {
    const isLargest = !seen.has(name);
    seen.add(name);
    const full = isLargest || count.get(name) === 1 || !province ? name : `${name}, ${province}`;
    if (!isLargest && seen.has(full)) return [];
    seen.add(full);
    return [{ name: full, latitude: to2(latitude), longitude: to2(longitude), people, timeZone }];
  });
}

/** Among towns of a similar size the capital is the one that people know. But New York comes before Washington. */
function capitalFirst({ towns }: Country, listed: readonly City[]): readonly City[] {
  const at = towns.findIndex(({ isCapital }) => isCapital);
  const [largest, capital] = [towns[0]!, towns[at]];
  const own = capital && listed.find(({ name }) => name === capital.name);
  if (!own || (largest.people > 200_000 && largest.people > 3 * capital.people)) return listed;
  return [own, ...listed.filter((town) => town !== own)];
}

/** Large, and not all in one corner: a suburb helps nobody who lives far away. */
function chooseCities(towns: readonly City[], extent: number): City[] {
  const chosen: City[] = [];
  const apart = (extent * KM_PER_DEGREE) / 16;
  for (const town of towns) {
    if (chosen.length === 14) break;
    if (chosen.every((other) => farApart(town, other, apart))) chosen.push(town);
  }
  return chosen;
}

/** A town that is not offered anyway. */
function exampleOf(towns: readonly City[], cities: readonly City[]): string {
  const others = towns.filter((town) => !cities.includes(town) && /^[\p{L} -]{4,14}$/u.test(town.name));
  return (others[12] ?? towns.at(-1)!).name;
}

/** The clock of most people. In a country with several, it is named after the largest city that has it. */
function clockOf(towns: readonly Town[], country: string) {
  const people = new Map<string, number>();
  for (const { timeZone, people: n } of towns) people.set(timeZone, (people.get(timeZone) ?? 0) + n + 1);
  const all = [...people.values()].reduce((sum, n) => sum + n, 0);
  const hours = (timeZone: string, month: number) => {
    const at = new Date(Date.UTC(2026, month, 1));
    const there = new Date(at.toLocaleString("en-US", { timeZone }) + " UTC");
    return (there.getTime() - at.getTime()) / 3_600_000;
  };
  const same = (a: string, b: string) => hours(a, 0) === hours(b, 0) && hours(a, 6) === hours(b, 6);
  const zones = [...people].map(([timeZone]) => {
    const together = [...people].filter(([other]) => same(other, timeZone)).reduce((sum, [, n]) => sum + n, 0);
    return { timeZone, together, own: people.get(timeZone)! };
  });
  const [main] = zones.sort((a, b) => b.together - a.together || b.own - a.own);
  // A few towns at a border are in the wrong zone. All of China uses the clock of Beijing, and Georgia that of Tbilisi.
  const isOnly = main!.together / all > 0.995 || ["Brunei", "China", "Georgia"].includes(country);
  const there = towns.filter(({ timeZone }) => same(timeZone, main!.timeZone));
  // Among small islands the capital is better known than the largest village.
  const largest = (there[0]!.people < 200_000 && there.find(({ isCapital }) => isCapital)) || there[0]!;
  return {
    timeZone: main!.timeZone,
    hoursAhead: hours(main!.timeZone, 0),
    name: isOnly ? country : largest.name,
  };
}

/** The outline as a path, with fewer points until it is small enough. Islands of less than a pixel stay when people live there. */
function drawn(rings: readonly Ring[], extent: number, maxKb: number, towns: readonly Town[] = [], box?: Box): string {
  const pixel = extent / 600;
  const digits = extent < 4 ? 3 : 2;
  const write = (ring: Ring) => `M${ring.map(([x, y]) => `${+x.toFixed(digits)} ${+y.toFixed(digits)}`).join("L")}Z`;
  for (let tolerance = Math.min(0.02, extent / 1500); ; tolerance *= 1.4) {
    const path = rings
      .flatMap((ring) => {
        if (ring.length < 4) return [];
        const { west, east, south, north } = boxOf([ring]);
        if (Math.max(east - west, north - south) < 3 * pixel) {
          const [x, y, r] = [(west + east) / 2, (south + north) / 2, 1.5 * pixel];
          const lives = towns.some((town) => {
            const at = { ...town, longitude: box && town.longitude < box.west ? town.longitude + 360 : town.longitude };
            return Math.hypot(at.longitude - x, at.latitude - y) < 3 * pixel || isInRing(at, ring);
          });
          return lives
            ? [
                write([
                  [x, y + r],
                  [x + r, y],
                  [x, y - r],
                  [x - r, y],
                ]),
              ]
            : [];
        }
        const line = simplify(ring, tolerance);
        return line.length > 3 ? [write(line.slice(0, -1))] : [];
      })
      .join("");
    if (path.length <= maxKb * 1024) return path;
  }
}
