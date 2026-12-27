import type { CSSProperties } from "react";
import type { Words } from "../../words/en.ts";
import type { City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import { DAY, type Earthquake } from "../../core/earthquake.ts";
import { KM_PER_DEGREE } from "../../core/geo.ts";
import { periodStart, type Period } from "../../core/period.ts";
import type { Region } from "../../core/region.ts";
import { colourOf, type Dot, isNarrow, type Label, type Size } from "./plot.ts";

const PADDING = 10;
const LABEL_HEIGHT = 18;

/** Wide countries have the timeline below the map instead of beside it. Then both share west to east. */
const GUTTER = 44;
const BETWEEN = 18;
const FOOT = 24;
/** The highest map, and the height of the timeline. */
const ACROSS = { narrow: { map: 340, time: 250 }, wide: { map: 416, time: 290 } };

/** How much wider than high the map is. */
const shapeOf = ({ map }: Region) => ((map.east - map.west) * map.longitude) / (map.north - map.south);
const isAcross = (region: Region, narrow: boolean) =>
  shapeOf(region) > (narrow ? (region.around === undefined ? 0.65 : 0.5) : 1.2);

/** For the element around a plot. Its class names choose between the narrow and the wide height. */
export function plotStyle(region: Region): CSSProperties {
  const shape = shapeOf(region);
  const across = ({ map, time }: { map: number; time: number }) =>
    `calc(min(${map}px, (100cqw - ${GUTTER}px) / ${shape.toFixed(4)}) + ${PADDING + BETWEEN + time + FOOT}px)`;
  const wide = isAcross(region, false);
  return {
    "--narrow": isAcross(region, true) ? across(ACROSS.narrow) : "clamp(24rem, 128cqw, 28.75rem)",
    // The timeline always gets half of the width.
    "--wide": wide ? across(ACROSS.wide) : `min(clamp(37.5rem, 52cqw, 45rem), ${(52 / shape).toFixed(2)}cqw)`,
    // Where the timeline starts, for text that lines up with it.
    "--timeline": wide ? "0px" : `calc((var(--plot) - ${2 * PADDING}px) * ${shape.toFixed(4)} + 48px)`,
  } as CSSProperties;
}
/** The same height for the app, which knows its width. */
export function plotHeight(region: Region, width: number): number {
  const shape = shapeOf(region);
  const narrow = isNarrow({ width, height: 0 });
  if (isAcross(region, narrow)) {
    const { map, time } = ACROSS[narrow ? "narrow" : "wide"];
    return Math.min(map, (width - GUTTER) / shape) + PADDING + BETWEEN + time + FOOT;
  }
  const between = (least: number, value: number, most: number) => Math.min(most, Math.max(least, value));
  return narrow ? between(384, 1.28 * width, 460) : Math.min(between(600, 0.52 * width, 720), (0.52 * width) / shape);
}
export const PLOT_HEIGHT = "[--plot:var(--narrow)] @min-[700px]:[--plot:var(--wide)]";

/** The map without its size, for a picture that CSS makes as large as in the plot. */
export function landOnly(region: Region, narrow: boolean) {
  const { north, south, west, east, longitude } = region.map;
  return {
    style: isAcross(region, narrow)
      ? {
          top: PADDING,
          left: GUTTER,
          width: `calc(100% - ${GUTTER}px)`,
          height: `min(${ACROSS[narrow ? "narrow" : "wide"].map}px, (100cqw - ${GUTTER}px) / ${shapeOf(region).toFixed(4)})`,
        }
      : { top: PADDING, height: `calc(100% - ${2 * PADDING}px)` },
    viewBox: `0 0 ${(east - west) * longitude} ${north - south}`,
    transform: `matrix(${longitude} 0 0 -1 ${-west * longitude} ${north})`,
  };
}

/** `timeY` is only different when the timeline is below the map. */
export type Placed = { mapX: number; y: number; timeX: number; timeY: number; r: number };

export type AxisLayout = {
  /** For an outline in longitude and latitude. */
  land: string;
  /** Where an earthquake is on the map, and when it was on the timeline. Both at the same height, or one below the other. */
  place: (quake: Earthquake) => Placed;
  dots: Dot[];
  /** To the timeline: to the right, or down to `y2`. */
  cityLines: { x1: number; x2: number; y: number; y2?: number; isYourCity: boolean }[];
  cityLabels: Label[];
  /** Below the timeline, or beside it at the height `y`. */
  ticks: { x: number; y?: number; text: string }[];
  floor: number;
  /** The map is a window with an edge when it shows only a part of the country. */
  mapWindow?: Size & { x: number; y: number };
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
  region: Region;
  t: Words;
  /** Instead of the period. */
  range?: Range;
  /** Kilometres around the city, drawn on the map. */
  around?: number;
};

export function layoutAxis(input: AxisInput): AxisLayout {
  return isAcross(input.region, isNarrow(input.size)) ? layoutAcross(input) : layoutBeside(input);
}

function layoutBeside({ size, quakes, period, now, city, range, around, region, t }: AxisInput): AxisLayout {
  const { north, south, west, east } = region.map;
  const narrow = isNarrow(size);
  const perLatitude = (size.height - 2 * PADDING) / (north - south);
  const perLongitude = perLatitude * region.map.longitude;
  const y = (latitude: number) => PADDING + (north - latitude) * perLatitude;
  const mapX = (longitude: number) => (longitude - west) * perLongitude;

  const { start, end } = range ?? { start: periodStart(period, now), end: now };
  // On a phone the timeline begins above the empty south-east of the map.
  const left = mapX(east) + (narrow ? (region.around === undefined ? -12 : 14) : 48);
  const right = size.width - (narrow ? 16 : 96);
  const timeX = (time: number) => left + ((time - start) / Math.max(1, end - start)) * (right - left);

  const place = (quake: Earthquake) => ({
    mapX: mapX(quake.longitude),
    timeX: timeX(quake.time),
    y: y(quake.latitude),
    timeY: y(quake.latitude),
    r: radiusOf(quake, narrow),
  });

  const cities = labelled({
    region,
    city,
    most: 5,
    isCrowded: (one, other) => Math.abs(y(one.latitude) - y(other.latitude)) < LABEL_HEIGHT,
  });
  const ticks = range ? yearTicks(range, right - left, t) : ticksFor(period, start, now, right - left, t);

  return {
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${-west * perLongitude} ${PADDING + north * perLatitude})`,
    place,
    dots: dotsOf(quakes, place),
    cityLines: cities.map((c) => ({ x1: mapX(c.longitude), x2: right, y: y(c.latitude), isYourCity: c === city })),
    // On a phone there is no room beside the timeline. The left end is free of the newest dots.
    cityLabels: cities.map((c) => ({
      text: t.town(c.name),
      x: narrow ? left : size.width,
      y: y(c.latitude) + (narrow ? -5 : 5),
      isYourCity: c === city,
    })),
    ticks: ticks.map(({ time, text }) => ({ x: timeX(time), text })),
    floor: y(region.map.timelineEnds),
    mapWindow:
      region.around === undefined
        ? undefined
        : { x: 1, y: PADDING, width: mapX(east) - 1, height: size.height - 2 * PADDING },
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

/** The map on top, and time running down from now. An earthquake is twice at the same distance from the left. */
function layoutAcross({ size, quakes, period, now, city, range, around, region, t }: AxisInput): AxisLayout {
  const { north, south, west, east, longitude } = region.map;
  const narrow = isNarrow(size);
  const shape = shapeOf(region);
  const room = size.width - GUTTER;
  const height = Math.min(ACROSS[narrow ? "narrow" : "wide"].map, room / shape);
  const width = height * shape;
  const first = GUTTER + (room - width) / 2;
  const perLatitude = height / (north - south);
  const perLongitude = perLatitude * longitude;
  const y = (latitude: number) => PADDING + (north - latitude) * perLatitude;
  const mapX = (longitude: number) => first + (longitude - west) * perLongitude;

  const { start, end } = range ?? { start: periodStart(period, now), end: now };
  const top = PADDING + height + BETWEEN;
  const bottom = size.height - FOOT;
  const timeY = (time: number) => top + ((end - time) / Math.max(1, end - start)) * (bottom - top);
  const place = (quake: Earthquake): Placed => {
    const x = mapX(quake.longitude);
    return { mapX: x, y: y(quake.latitude), timeX: x, timeY: timeY(quake.time), r: radiusOf(quake, narrow) };
  };

  // Half of a name on each side, and some space.
  const reach = (c: City) => t.town(c.name).length * 3.5 + 8;
  const cities = labelled({
    region,
    city,
    most: narrow ? 4 : 7,
    isCrowded: (one, other) => Math.abs(mapX(one.longitude) - mapX(other.longitude)) < reach(one) + reach(other),
  });
  const ticks = range ? yearTicks(range, bottom - top, t) : ticksFor(period, start, now, bottom - top, t);

  return {
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${first - west * perLongitude} ${PADDING + north * perLatitude})`,
    place,
    dots: dotsOf(quakes, place),
    cityLines: cities.map((c) => ({
      x1: mapX(c.longitude),
      x2: mapX(c.longitude),
      y: y(c.latitude),
      y2: bottom,
      isYourCity: c === city,
    })),
    cityLabels: cities.map((c) => ({
      text: t.town(c.name),
      x: Math.min(size.width - reach(c), Math.max(reach(c), mapX(c.longitude))),
      y: bottom + 17,
      anchor: "middle",
      isYourCity: c === city,
    })),
    ticks: ticks.map(({ time, text }) => ({ x: 0, y: timeY(time), text })),
    floor: bottom,
    mapWindow: { x: first, y: PADDING, width: mapX(east) - first, height },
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

const radiusOf = ({ magnitude }: Earthquake, narrow: boolean) =>
  (narrow ? 0.8 : 1.25) * 1.72 ** (magnitude - 3.6) + 0.4;

/** Every earthquake twice: on the map and on the timeline. The strongest first, so they hide no other. */
export const dotsOf = (quakes: Catalogue, place: (quake: Earthquake) => Placed): Dot[] =>
  quakes
    .toSorted((a, b) => b.magnitude - a.magnitude)
    .flatMap((quake): Dot[] => {
      const { mapX, timeX, y, timeY, r } = place(quake);
      const kind = colourOf(quake);
      return [
        { quake, x: mapX, y, r, kind },
        { quake, x: timeX, y: timeY, r, kind },
      ];
    });

type LabelledInput = {
  region: Region;
  city: City | null;
  most: number;
  isCrowded: (one: City, other: City) => boolean;
};
/** The visitor's city, and the most important ones that leave room for its name and each other. */
function labelled({ region, city, most, isCrowded }: LabelledInput): City[] {
  const chosen: City[] = city ? [city] : [];
  for (const name of region.map.cities) {
    const next = region.cities.find((c) => c.name === name);
    if (next && next !== city && chosen.length < most && chosen.every((c) => !isCrowded(next, c))) chosen.push(next);
  }
  return chosen;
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
  const earliest = period === "all" ? 1900 : new Date(start * 1000).getUTCFullYear() + 1;
  const step = period === "all" ? stepFor(year - earliest, [20, 50, 100]) : stepFor(10, [1, 2, 3, 5]);
  const first = period === "all" ? roundYear(earliest, step, t) : earliest;
  const ticks = [];
  for (let y = first; y <= year; y += step) ticks.push({ time: seconds(y, 0), text: t.year(y) });
  return ticks;
}

/** The first year from `year` on that is round in the calendar of the reader. */
const roundYear = (year: number, step: number, { yearsAhead }: Words) =>
  Math.ceil((year + yearsAhead) / step) * step - yearsAhead;

/** For whole years: months when it is one year, and round years when there are many. */
export function yearTicks({ start, end }: Range, width: number, t: Words): { time: number; text: string }[] {
  // The year begins there some hours before it does in UTC.
  const first = new Date((start + DAY) * 1000).getUTCFullYear();
  const last = new Date(end * 1000).getUTCFullYear();
  if (first === last) return ticksFor("1y", start, end, width, t);
  const step = firstRoomyStep(width / ((end - start) / (365.25 * DAY)), [1, 2, 5, 10, 20, 50, 100]);
  const ticks = [];
  for (let y = roundYear(first, step, t); y <= last; y += step) {
    ticks.push({ time: Date.UTC(y, 0) / 1000, text: t.year(y) });
  }
  return ticks;
}
