import type { Words } from "../../words/words.ts";
import { CITIES, type City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Earthquake, Point } from "../../core/earthquake.ts";
import { colourOf, type Dot, EAST, isNarrow, type Label, NORTH, type Size, SOUTH } from "./plot.ts";

const DEPTH_LINES = [50, 100, 150];
/** Most deep earthquakes are here, so the depth lines are right for this longitude. */
const DEEP_WEST = 94.8;

export type DepthLayout = {
  land: string;
  /** The point on the ground and the earthquake below it. Without a known depth only the ground is known. */
  place: (quake: Earthquake) => { x: number; ground: number; y: number; r: number };
  dots: Dot[];
  depthLines: { y: number; text: string }[];
  cities: Label[];
};

type DepthInput = { size: Size; quakes: Catalogue; city: City | null; t: Words };

/** The country lying flat, seen from the east: north is to the right, west is further away and higher on the page. */
export function layoutDepth({ size, quakes, city, t }: DepthInput): DepthLayout {
  const narrow = isNarrow(size);
  const shift = narrow ? { x: 6, y: 7 } : { x: 24, y: 15 };
  const perKm = narrow ? 1.5 : 2.4;
  const front = narrow ? 75 : 245;
  const perLatitude = (size.width - (EAST - 92.1) * shift.x) / (NORTH - SOUTH);
  const x = ({ longitude, latitude }: Point) => (latitude - SOUTH) * perLatitude + (EAST - longitude) * shift.x;
  const y = ({ longitude }: Pick<Point, "longitude">, km = 0) => front - (EAST - longitude) * shift.y + km * perKm;

  const place = (quake: Earthquake) => ({
    x: x(quake),
    ground: y(quake),
    y: y(quake, quake.depth ?? 0),
    r: (narrow ? 0.8 : 1.3) * 1.7 ** (quake.magnitude - 3.6) + 0.5,
  });

  const labels: Label[] = [];
  const usual = narrow
    ? ["Yangon", "Mandalay", "Myitkyina"]
    : ["Dawei", "Yangon", "Naypyidaw", "Mandalay", "Myitkyina"];
  // Your city comes first. A label too close to an earlier one is left out.
  for (const c of [...(city ? [city] : []), ...CITIES.filter((c) => c !== city && usual.includes(c.name))]) {
    const at = { x: x(c), y: y(c) };
    const isCrowded = labels.some((label) => Math.abs(label.x - at.x) < 72 && Math.abs(label.y - at.y) < 18);
    if (!isCrowded) labels.push({ text: t.town(c.name), ...at, isYourCity: c === city });
  }

  return {
    land: `matrix(${-shift.x} ${shift.y} ${perLatitude} 0 ${EAST * shift.x - SOUTH * perLatitude} ${front - EAST * shift.y})`,
    place,
    // From the far west to the near east, as they would hide each other.
    dots: quakes
      .filter((quake) => quake.depth !== null)
      .toSorted((a, b) => a.longitude - b.longitude)
      .map((quake) => {
        const { x, y, r } = place(quake);
        return { quake, x, y, r, kind: colourOf(quake) };
      }),
    depthLines: DEPTH_LINES.map((km) => ({ y: y({ longitude: DEEP_WEST }, km), text: t.depthOf(km) })),
    cities: labels,
  };
}
