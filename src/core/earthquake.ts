export type Point = { longitude: number; latitude: number };

/** Inside the border, or in the sea close to the coast. */
export type Zone = "inside" | "offshore";

export type Earthquake = Point & {
  id: string;
  magnitude: number;
  /** Seconds since 1970. Negative before that. */
  time: number;
  /** Kilometres. USGS does not always know it. */
  depth: number | null;
  place: string;
  /** How many people told USGS they felt it. */
  felt: number;
  zone: Zone;
  /** So close to a land border that it may have been on the other side. */
  nearBorder: boolean;
};

export const DAY = 86_400;

export const newestFirst = (a: Earthquake, b: Earthquake) => b.time - a.time;
