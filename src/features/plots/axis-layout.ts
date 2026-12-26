import type { Words } from "../../words/words.ts";
import { CITIES, type City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import { DAY, type Earthquake, type Point } from "../../core/earthquake.ts";
import { KM_PER_DEGREE } from "../../core/geo.ts";
import { periodStart, type Period } from "../../core/period.ts";
import { colourOf, type Dot, EAST, isNarrow, type Label, NORTH, type Size, SOUTH, WEST } from "./plot.ts";

const PADDING = 10;
/** One degree of longitude is this much of one degree of latitude in the middle of Myanmar. */
const LONGITUDE = 0.945;
/** The southernmost earthquake since 1900 is at 11.7 degrees. */
const TIMELINE_ENDS = 11.3;
const USUAL_CITIES = ["Myitkyina", "Mandalay", "Naypyidaw", "Yangon"];
const LABEL_HEIGHT = 18;

/** Where the timeline starts on a wide plot, for text that lines up with it. */
const MAP_WIDTH = ((EAST - WEST) * LONGITUDE) / (NORTH - SOUTH);
export const TIMELINE_LEFT = `calc((var(--plot) - ${2 * PADDING}px) * ${MAP_WIDTH.toFixed(4)} + 48px)`;

/** The map without its size, for a picture that CSS makes as high as the plot. */
export const LAND_ONLY = {
  style: { top: PADDING, height: `calc(100% - ${2 * PADDING}px)` },
  viewBox: `0 0 ${(EAST - WEST) * LONGITUDE} ${NORTH - SOUTH}`,
  transform: `matrix(${LONGITUDE} 0 0 -1 ${-WEST * LONGITUDE} ${NORTH})`,
};

export type AxisLayout = {
  /** For an outline in longitude and latitude. */
  land: string;
  /** Where an earthquake is on the map, and when it was on the timeline. Both at the same height. */
  place: (quake: Earthquake) => { mapX: number; timeX: number; y: number; r: number };
  dots: Dot[];
  cityLines: { x1: number; x2: number; y: number; isYourCity: boolean }[];
  cityLabels: Label[];
  ticks: { x: number; text: string }[];
  floor: number;
  /** The map is a window with an edge when it shows only a part of the country. */
  mapWindow?: Size;
  /** Around the city, when asked for. */
  circle?: { cx: number; cy: number; rx: number; ry: number };
};

/** From and until, in seconds. */
export type Range = { start: number; end: number };

type AxisInput = {
  size: Size;
  quakes: Catalogue;
  period: Period;
  now: number;
  city: City | null;
  t: Words;
  /** Instead of the period. */
  range?: Range;
  /** Kilometres around the city, drawn on the map. */
  around?: number;
};

export function layoutAxis({ size, quakes, period, now, city, range, around, t }: AxisInput): AxisLayout {
  const narrow = isNarrow(size);
  const perLatitude = (size.height - 2 * PADDING) / (NORTH - SOUTH);
  const perLongitude = perLatitude * LONGITUDE;
  const y = (latitude: number) => PADDING + (NORTH - latitude) * perLatitude;
  const mapX = (longitude: number) => (longitude - WEST) * perLongitude;

  const { start, end } = range ?? { start: periodStart(period, now), end: now };
  // On a phone the timeline begins above the empty south-east of the map.
  const left = mapX(EAST) + (narrow ? -12 : 48);
  const right = size.width - (narrow ? 16 : 96);
  const timeX = (time: number) => left + ((time - start) / Math.max(1, end - start)) * (right - left);

  const place = (quake: Earthquake) => ({
    mapX: mapX(quake.longitude),
    timeX: timeX(quake.time),
    y: y(quake.latitude),
    r: (narrow ? 0.8 : 1.25) * 1.72 ** (quake.magnitude - 3.6) + 0.4,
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

  const isCrowded = (other: Point) => city !== null && Math.abs(y(city.latitude) - y(other.latitude)) < LABEL_HEIGHT;
  const cities: City[] = CITIES.filter((c) => c !== city && USUAL_CITIES.includes(c.name) && !isCrowded(c));
  if (city) cities.push(city);
  const ticks = range ? yearTicks(range, right - left, t) : ticksFor(period, start, now, right - left, t);

  return {
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${-WEST * perLongitude} ${PADDING + NORTH * perLatitude})`,
    place,
    dots,
    cityLines: cities.map((c) => ({ x1: mapX(c.longitude), x2: right, y: y(c.latitude), isYourCity: c === city })),
    // On a phone there is no room beside the timeline. The left end is free of the newest dots.
    cityLabels: cities.map((c) => ({
      text: t.town(c.name),
      x: narrow ? left : size.width,
      y: y(c.latitude) + (narrow ? -5 : 5),
      isYourCity: c === city,
    })),
    ticks: ticks.map(({ time, text }) => ({ x: timeX(time), text })),
    floor: y(TIMELINE_ENDS),
    circle:
      city && around
        ? {
            cx: mapX(city.longitude),
            cy: y(city.latitude),
            rx: (around / KM_PER_DEGREE / Math.cos((city.latitude * Math.PI) / 180)) * perLongitude,
            ry: (around / KM_PER_DEGREE) * perLatitude,
          }
        : undefined,
  };
}

/** The first step that leaves enough room for a label, when each unit is `unitWidth` wide. */
export function firstRoomyStep(unitWidth: number, steps: number[], labelWidth = 40): number {
  return steps.find((step) => unitWidth * step >= labelWidth) ?? steps.at(-1)!;
}

export function ticksFor(
  period: Period,
  start: number,
  now: number,
  width: number,
  t: Words,
): { time: number; text: string }[] {
  const today = new Date(now * 1000);
  const year = today.getUTCFullYear();
  const seconds = (year: number, month: number) => Date.UTC(year, month) / 1000;
  const stepFor = (count: number, steps: number[]) => firstRoomyStep(width / count, steps);

  if (period === "1y") {
    const month = today.getUTCMonth();
    const step = stepFor(12, [1, 2, 3, 4, 6]);
    return Array.from({ length: 12 }, (_, i) => month - 11 + i)
      .filter((m) => (month - m) % step === 0 && seconds(year, m) > start)
      .map((m) => ({ time: seconds(year, m), text: t.shortMonth((m + 12) % 12) }));
  }
  const first = period === "all" ? 1900 : new Date(start * 1000).getUTCFullYear() + 1;
  const step = period === "all" ? stepFor(year - first, [20, 50, 100]) : stepFor(10, [1, 2, 3, 5]);
  const ticks = [];
  for (let y = first; y <= year; y += step) ticks.push({ time: seconds(y, 0), text: t.plain(y) });
  return ticks;
}

/** For whole years: months when it is one year, and round years when there are many. */
export function yearTicks({ start, end }: Range, width: number, t: Words): { time: number; text: string }[] {
  // The year begins in Myanmar some hours before it does in UTC.
  const first = new Date((start + DAY) * 1000).getUTCFullYear();
  const last = new Date(end * 1000).getUTCFullYear();
  if (first === last) return ticksFor("1y", start, end, width, t);
  const step = firstRoomyStep(width / ((end - start) / (365.25 * DAY)), [1, 2, 5, 10, 20, 50, 100]);
  const ticks = [];
  for (let y = Math.ceil(first / step) * step; y <= last; y += step) {
    ticks.push({ time: Date.UTC(y, 0) / 1000, text: t.plain(y) });
  }
  return ticks;
}
