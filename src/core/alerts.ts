import type { Earthquake, Point } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";

/** Kilometres around the town. 0 is every earthquake in the list. */
export const ALERT_RADII = [50, 100, 200, 0] as const;
export type AlertRadius = (typeof ALERT_RADII)[number];
/** USGS lists few below 4 here, so a smaller choice would promise too much. */
export const ALERT_MAGNITUDES = [4, 5, 6] as const;
export type AlertMagnitude = (typeof ALERT_MAGNITUDES)[number];

/** What someone wants to hear about. */
export type AlertChoice = { town: string; radius: AlertRadius; magnitude: AlertMagnitude };
export const FIRST_CHOICE = { radius: 100, magnitude: 4 } as const;

/** USGS often corrects the magnitude, and sometimes gives an earthquake a new name. */
export const isSameEvent = (a: Pick<Earthquake, "id" | "time"> & Point, b: Pick<Earthquake, "id" | "time"> & Point) =>
  a.id === b.id || (Math.abs(a.time - b.time) < 30 && distanceKm(a, b) < 100);

/** A correction from 4.9 to 5.1 is news for whoever chose 5. */
export const isNews = (magnitude: number, before: number) =>
  ALERT_MAGNITUDES.some((least) => before < least && magnitude >= least);
