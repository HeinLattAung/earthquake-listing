import { between, strongest, type Catalogue } from "./catalogue.ts";
import { DAY, type Earthquake } from "./earthquake.ts";

const STRONG_MAGNITUDE = 6;
const STRONG_FOR = 7 * DAY;

/** Strong and recent: the top of a page about it is red. */
export const isAlarming = ({ magnitude, time }: Earthquake, now: number) =>
  magnitude >= STRONG_MAGNITUDE && time > now - STRONG_FOR;

export type Headline = {
  quake: Earthquake;
  isStrong: boolean;
  /** Earthquakes after it. */
  since: Catalogue;
};

/** The latest earthquake, unless a strong one in the last 7 days still matters more. See DESIGN.md. */
export function findHeadline(catalogue: Catalogue, now: number): Headline | null {
  const known = between(catalogue, -Infinity, now);
  const [top] = strongest(between(known, now - STRONG_FOR), 1);
  const isStrong = top !== undefined && isAlarming(top, now);
  const quake = isStrong ? top : known[0];
  return quake ? { quake, isStrong, since: between(known, quake.time) } : null;
}
