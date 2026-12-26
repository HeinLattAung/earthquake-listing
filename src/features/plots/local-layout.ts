import type { Words } from "../../words/words.ts";
import { type City, CITIES } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import { DAY, type Earthquake } from "../../core/earthquake.ts";
import { distanceKm, KM_PER_DEGREE } from "../../core/geo.ts";
import { periodStart } from "../../core/period.ts";
import { NEARBY_KM } from "../../core/surroundings.ts";
import { type AxisLayout, firstRoomyStep, ticksFor } from "./axis-layout.ts";
import { colourOf, type Dot, isNarrow, type Label, type Size } from "./plot.ts";

/** Below the map, for the dates. */
const TICKS = 32;
const GAP = 48;
export const LOCAL_TIMELINE_LEFT = `calc(var(--plot) + ${GAP - TICKS}px)`;

/** Either since 1900, or the time from an earthquake until `until`. */
export type Span = { from: "1900" } | { from: "quake"; until: number };

type LocalInput = {
  size: Size;
  centre: Earthquake;
  quakes: Catalogue;
  span: Span;
  now: number;
  city: City | null;
  t: Words;
};

/** Like the main plot, but only the country around one earthquake. */
export function layoutLocal({ size, centre, quakes, span, now, city, t }: LocalInput): AxisLayout {
  const narrow = isNarrow(size);
  const side = size.height - TICKS;
  const perKm = side / (2 * NEARBY_KM);
  const perLatitude = perKm * KM_PER_DEGREE;
  const perLongitude = perLatitude * Math.cos((centre.latitude * Math.PI) / 180);
  const y = (latitude: number) => side / 2 - (latitude - centre.latitude) * perLatitude;
  const mapX = (longitude: number) => side / 2 + (longitude - centre.longitude) * perLongitude;

  const left = side + (narrow ? 14 : GAP);
  const right = size.width - (narrow ? 22 : 96);
  const width = right - left;
  const [start, end] = span.from === "1900" ? [periodStart("all", now), now] : [centre.time, span.until];
  const timeX = (time: number) => left + ((time - start) / Math.max(1, end - start)) * width;

  const place = (quake: Earthquake) => ({
    mapX: mapX(quake.longitude),
    timeX: timeX(quake.time),
    y: y(quake.latitude),
    r: (narrow ? 1 : 1.8) * 1.65 ** (quake.magnitude - 3.6) + 0.4,
  });
  const dots = quakes
    .toSorted((a, b) => b.magnitude - a.magnitude)
    .flatMap((quake): Dot[] => {
      const { mapX, timeX, y, r } = place(quake);
      const kind = colourOf(quake);
      return [
        { quake, x: mapX, y, r, kind },
        { quake, x: timeX, y, r, kind },
      ];
    });

  const cities: City[] = [];
  for (const c of [...(city ? [city] : []), ...CITIES.filter((c) => c !== city)]) {
    const isInside = distanceKm(c, centre) < NEARBY_KM * 0.97;
    if (isInside && cities.every((other) => Math.abs(y(other.latitude) - y(c.latitude)) >= 18)) cities.push(c);
  }

  return {
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${mapX(0)} ${y(0)})`,
    place,
    dots,
    cityLines: cities.map((c) => ({ x1: mapX(c.longitude), x2: right, y: y(c.latitude), isYourCity: c === city })),
    cityLabels: cities.map((c): Label => ({
      text: t.town(c.name),
      x: narrow ? left : size.width,
      y: y(c.latitude) + (narrow ? -5 : 5),
      isYourCity: c === city,
    })),
    ticks:
      span.from === "1900"
        ? ticksFor("all", start, now, width, t).map(({ time, text }) => ({ x: timeX(time), text }))
        : ticksAfter(end - start, width, t).map(({ seconds, text }) => ({ x: timeX(start + seconds), text })),
    floor: side,
    mapWindow: { width: side, height: side },
  };
}

/** Counted from the earthquake: "5 days", or hours when little time has passed. */
export function ticksAfter(length: number, width: number, t: Words): { seconds: number; text: string }[] {
  const [unit, name, steps]: [number, "hour" | "day", number[]] =
    length < 2 * DAY ? [3600, "hour", [1, 2, 3, 6, 12, 24]] : [DAY, "day", [1, 2, 5, 10, 15, 30]];
  const step = firstRoomyStep(width / (length / unit), steps, 56);
  const ticks = [];
  for (let n = step; n * unit <= length; n += step) ticks.push({ seconds: n * unit, text: t.after(n, name) });
  return ticks;
}
