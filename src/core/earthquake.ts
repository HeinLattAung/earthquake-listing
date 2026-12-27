export type Point = { longitude: number; latitude: number };

/** Inside the border, in the sea close to the coast, or on land close behind the border. */
export type Zone = "inside" | "offshore" | "abroad";

/** Official services of countries: Thailand, Japan, New Zealand and Indonesia. */
export type Service = "tmd" | "jma" | "geonet" | "bmkg";
/** The US Geological Survey lists the whole world. */
export type Source = "usgs" | Service;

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
  /** Who listed it. USGS, unless it is there. */
  source?: Service;
};

export const DAY = 86_400;

export const newestFirst = (a: Pick<Earthquake, "time">, b: Pick<Earthquake, "time">) => b.time - a.time;
