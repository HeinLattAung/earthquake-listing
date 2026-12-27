import type { Words } from "../../words/en.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import { citiesNear, type City } from "../../core/cities.ts";
import type { Earthquake, Point } from "../../core/earthquake.ts";
import { distanceKm, KM_PER_DEGREE } from "../../core/geo.ts";
import type { Region } from "../../core/region.ts";
import { NEARBY_KM } from "../../core/surroundings.ts";
import { colourOf, type Dot, isNarrow, type Label, type Size } from "./plot.ts";

/** Above the ground, for the names of cities. */
const SKY = 30;
/** Below the deepest line, for a dot. */
const FLOOR = 12;

/** The deepest line: enough for all, so shallow earthquakes do not leave an empty picture. */
export const deepestLine = (quakes: Catalogue) =>
  Math.max(50, Math.ceil(Math.max(0, ...quakes.map(({ depth }) => depth ?? 0)) / 50) * 50);

/** For the phone app, which has no CSS. */
export const sectionPixels = (quakes: Catalogue, width: number) =>
  (deepestLine(quakes) / (2 * NEARBY_KM)) * width + SKY + FLOOR;

/** `100cqw` is the width of the plot. */
export const sectionHeight = (quakes: Catalogue) =>
  `calc(${deepestLine(quakes) / (2 * NEARBY_KM)} * 100cqw + ${SKY + FLOOR}px)`;

export type SectionLayout = {
  place: (quake: Earthquake) => { x: number; ground: number; y: number; r: number };
  dots: Dot[];
  ground: number;
  depthLines: { y: number; text: string }[];
  cities: Label[];
};

type SectionInput = { size: Size; centre: Earthquake; quakes: Catalogue; city: City | null; region: Region; t: Words };

/** A cut through the ground from west to east. Depth and distance have the same scale. */
export function layoutSection({ size, centre, quakes, city, region, t }: SectionInput): SectionLayout {
  const narrow = isNarrow(size);
  const perKm = size.width / (2 * NEARBY_KM);
  const perLongitude = KM_PER_DEGREE * Math.cos((centre.latitude * Math.PI) / 180) * perKm;
  const x = ({ longitude }: Point) => size.width / 2 + (longitude - centre.longitude) * perLongitude;

  const place = (quake: Earthquake) => ({
    x: x(quake),
    ground: SKY,
    y: SKY + (quake.depth ?? 0) * perKm,
    r: (narrow ? 1 : 1.7) * 1.65 ** (quake.magnitude - 3.6) + 0.5,
  });

  const cities: Label[] = [];
  for (const c of [...(city ? [city] : []), ...citiesNear(region, centre).filter((c) => c !== city)]) {
    if (distanceKm(c, centre) > NEARBY_KM * 0.85) continue;
    if (cities.every((label) => Math.abs(label.x - x(c)) >= 76))
      cities.push({ text: t.town(c.name), x: x(c), y: SKY, isYourCity: c === city });
  }

  return {
    place,
    dots: quakes
      .filter((quake) => quake.depth !== null)
      .toSorted((a, b) => b.magnitude - a.magnitude)
      .map((quake) => {
        const { x, y, r } = place(quake);
        return { quake, x, y, r, kind: colourOf(quake) };
      }),
    ground: SKY,
    depthLines: Array.from({ length: deepestLine(quakes) / 50 }, (_, i) => {
      const km = (i + 1) * 50;
      return { y: SKY + km * perKm, text: t.depthOf(km) };
    }),
    cities,
  };
}
