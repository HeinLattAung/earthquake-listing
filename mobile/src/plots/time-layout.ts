import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { type Range, yearTicks } from "../../../src/features/plots/axis-layout.ts";
import { ticksAfter } from "../../../src/features/plots/local-layout.ts";
import { colourOf, type Dot, type Size } from "../../../src/features/plots/plot.ts";
import type { Words } from "../../../src/words/en.ts";

/** Room for the numbers on the left, the years below and half a large dot on the other sides. */
const LEFT = 26;
const RIGHT = 14;
const TOP = 14;
const FOOT = 24;

export type TimeLayout = {
  dots: Dot[];
  place: (quake: Earthquake) => { x: number; y: number; r: number };
  ticks: { x: number; text: string }[];
  magnitudes: { y: number; value: number }[];
  left: number;
  floor: number;
};

type TimeInput = {
  quakes: Catalogue;
  range: Range;
  size: Size;
  t: Words;
  /** Count hours or days from the beginning, instead of naming years. */
  isCounted?: boolean;
};

/** Time to the right, magnitude up: the strongest stand out, and the many weak ones of today stay at the bottom. */
export function layoutTime({ quakes, range: { start, end }, size, t, isCounted = false }: TimeInput): TimeLayout {
  const floor = size.height - FOOT;
  const width = size.width - LEFT - RIGHT;
  const magnitudes = quakes.map(({ magnitude }) => magnitude);
  // Without a spread because of the thousands since 1900.
  const least = Math.floor(magnitudes.reduce((a, b) => Math.min(a, b), 9));
  const most = Math.max(least + 2, Math.ceil(magnitudes.reduce((a, b) => Math.max(a, b), 0)));
  const x = (time: number) => LEFT + ((time - start) / Math.max(1, end - start)) * width;
  const y = (magnitude: number) => floor - 4 - ((magnitude - least) / (most - least)) * (floor - 4 - TOP);
  const place = ({ time, magnitude }: Earthquake) => ({
    x: x(time),
    y: y(magnitude),
    r: 1.4 + 0.42 * 1.62 ** (magnitude - 3),
  });
  return {
    place,
    // The strongest first, so they hide no other.
    dots: quakes
      .toSorted((a, b) => b.magnitude - a.magnitude)
      .map((quake) => ({ quake, ...place(quake), kind: colourOf(quake) })),
    ticks: isCounted
      ? ticksAfter(end - start, width, t).map(({ seconds, text }) => ({ x: x(start + seconds), text }))
      : yearTicks({ start, end }, width, t).map(({ time, text }) => ({ x: x(time), text })),
    magnitudes: Array.from({ length: most - least + 1 }, (_, i) => ({ value: least + i, y: y(least + i) })),
    left: LEFT,
    floor,
  };
}
