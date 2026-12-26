// Writes src/data/borders.json from Natural Earth. Needed only if the border data changes.
import { writeFile } from "node:fs/promises";
import type { Ring } from "../src/core/geo.ts";
import type { Borders } from "../src/core/zone.ts";

const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson";
const AREA = { west: 88, east: 106, south: 5, north: 32 };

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
  const outer = geometry.type === "Polygon" ? [geometry.coordinates[0]!] : geometry.coordinates.map((polygon) => polygon[0]!);
  // Far from Myanmar a rough outline is enough. Near it every point stays, so shared borders still match.
  return outer
    .filter((ring) => ring.some(isInArea))
    .map((ring) => ring.filter((point, i) => isInArea(point) || i % 25 === 0 || i === ring.length - 1))
    .map((ring) => ring.map(([x, y]): Ring[number] => [Number(x.toFixed(3)), Number(y.toFixed(3))]));
}

const borders: Borders = { myanmar: ringsOf("MMR"), neighbours: ["BGD", "IND", "BTN", "CHN", "LAO", "THA"].flatMap(ringsOf) };
await writeFile(new URL("../src/data/borders.json", import.meta.url), JSON.stringify(borders) + "\n");
console.log(`${borders.myanmar.length} rings for Myanmar, ${borders.neighbours.length} for its neighbours`);
