// Writes borders.json of a region from Natural Earth. Needed only for a new country, or if the border data changes.
import { writeFile } from "node:fs/promises";
import type { Ring } from "../src/core/geo.ts";
import type { Borders } from "../src/core/zone.ts";
import { chosenCountry, COUNTRIES, fileOf } from "./countries.ts";

const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson";
const id = chosenCountry();
const { code, neighbours, area: AREA } = COUNTRIES[id];

type Geometry = { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
type World = { features: { properties: { ISO_A3_EH: string }; geometry: Geometry }[] };

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`Natural Earth answered ${response.status}`);
const world = (await response.json()) as World;

const isInArea = ([x, y]: Ring[number]) => x > AREA.west && x < AREA.east && y > AREA.south && y < AREA.north;

function ringsOf(country: string): Ring[] {
  const found = world.features.find((feature) => feature.properties.ISO_A3_EH === country);
  if (!found) throw new Error(`No border for ${country}`);
  const { geometry } = found;
  const outer =
    geometry.type === "Polygon" ? [geometry.coordinates[0]!] : geometry.coordinates.map((polygon) => polygon[0]!);
  // Far from the country a rough outline is enough. Near it every point stays, so shared borders still match.
  return outer
    .filter((ring) => ring.some(isInArea))
    .map((ring) => ring.filter((point, i) => isInArea(point) || i % 25 === 0 || i === ring.length - 1))
    .map((ring) => ring.map(([x, y]): Ring[number] => [Number(x.toFixed(3)), Number(y.toFixed(3))]));
}

const borders: Borders = { country: ringsOf(code), neighbours: neighbours.flatMap(ringsOf) };
await writeFile(fileOf(id, "borders.json"), JSON.stringify(borders) + "\n");
console.log(`${borders.country.length} rings for the country, ${borders.neighbours.length} for its neighbours`);
