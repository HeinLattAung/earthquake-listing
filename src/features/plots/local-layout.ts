import type { Words } from "../../words/en.ts";
import { citiesNear, type City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import { DAY, type Earthquake, type Point } from "../../core/earthquake.ts";
import { distanceKm, KM_PER_DEGREE } from "../../core/geo.ts";
import { type Period, periodStart } from "../../core/period.ts";
import type { Region } from "../../core/region.ts";
import { NEARBY_KM } from "../../core/surroundings.ts";
import { type AxisLayout, dotsOf, firstRoomyStep, ticksFor } from "./axis-layout.ts";
import { isNarrow, type Label, type Size } from "./plot.ts";

/** Below the map, for the dates. */
const TICKS = 32;
const GAP = 48;
export const LOCAL_TIMELINE_LEFT = `calc(var(--plot) + ${GAP - TICKS}px)`;

/** Since 1900, another period, or the time from an earthquake until `until`. */
export type Span = { from: "1900" } | { from: "period"; period: Period } | { from: "quake"; until: number };

type LocalInput = {
  size: Size;
  /** An earthquake when the span begins with it. */
  centre: Point & { time?: number };
  /** From the middle of the map to its edge, in kilometres. */
  reach?: number;
  /** Kilometres around the middle, drawn as a circle. */
  around?: number;
  /** Instead of the name of the city. */
  cityLabel?: string;
  quakes: Catalogue;
  span: Span;
  now: number;
  city: City | null;
  region: Region;
  t: Words;
};

/** Like the main plot, but only the country around one place. */
export function layoutLocal({
  size,
  centre,
  reach = NEARBY_KM,
  around,
  quakes,
  span,
  now,
  city,
  cityLabel,
  region,
  t,
}: LocalInput): AxisLayout {
  const narrow = isNarrow(size);
  const side = size.height - TICKS;
  const perKm = side / (2 * reach);
  const perLatitude = perKm * KM_PER_DEGREE;
  const perLongitude = perLatitude * Math.cos((centre.latitude * Math.PI) / 180);
  const y = (latitude: number) => side / 2 - (latitude - centre.latitude) * perLatitude;
  const mapX = (longitude: number) => side / 2 + (longitude - centre.longitude) * perLongitude;

  const left = side + (narrow ? 14 : GAP);
  const right = size.width - (narrow ? 22 : 96);
  const width = right - left;
  const period = span.from === "1900" ? "all" : span.from === "period" ? span.period : null;
  const [start, end] = span.from === "quake" ? [centre.time ?? now, span.until] : [periodStart(period!, now), now];
  const timeX = (time: number) => left + ((time - start) / Math.max(1, end - start)) * width;

  const place = (quake: Earthquake) => ({
    mapX: mapX(quake.longitude),
    timeX: timeX(quake.time),
    y: y(quake.latitude),
    timeY: y(quake.latitude),
    r: (narrow ? 1 : 1.8) * 1.65 ** (quake.magnitude - 3.6) + 0.4,
  });
  const cities: City[] = [];
  for (const c of [...(city ? [city] : []), ...citiesNear(region, centre).filter((c) => c !== city)]) {
    const isInside = distanceKm(c, centre) < reach * 0.97;
    if (isInside && cities.every((other) => Math.abs(y(other.latitude) - y(c.latitude)) >= 18)) cities.push(c);
  }

  return {
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${mapX(0)} ${y(0)})`,
    place,
    dots: dotsOf(quakes, place),
    cityLines: cities.map((c) => ({ x1: mapX(c.longitude), x2: right, y: y(c.latitude), isYourCity: c === city })),
    cityLabels: cities.map((c): Label => ({
      text: c === city && cityLabel ? cityLabel : t.town(c.name),
      x: narrow ? left : size.width,
      y: y(c.latitude) + (narrow ? -5 : 5),
      isYourCity: c === city,
    })),
    ticks: period
      ? ticksFor(period, start, now, width, t).map(({ time, text }) => ({ x: timeX(time), text }))
      : ticksAfter(end - start, width, t).map(({ seconds, text }) => ({ x: timeX(start + seconds), text })),
    floor: side,
    mapWindow: { x: 0, y: 0, width: side, height: side },
    circle: around ? { cx: side / 2, cy: side / 2, rx: around * perKm, ry: around * perKm } : undefined,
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
