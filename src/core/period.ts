import { between, type Catalogue } from "./catalogue.ts";
import { DAY } from "./earthquake.ts";

export type Period = "1y" | "10y" | "all";

export const PERIODS: readonly Period[] = ["1y", "10y", "all"];

export function periodStart(period: Period, now: number): number {
  if (period === "all") return Date.UTC(1900, 0, 1) / 1000;
  return now - (period === "1y" ? 365 : 3652) * DAY;
}

/** The part of the catalogue in the period, up to now. */
export function inPeriod(catalogue: Catalogue, period: Period, now: number): Catalogue {
  return between(catalogue, periodStart(period, now), now);
}

/** Too few for a picture. */
const FEW = 4;

/** Where hardly anything happens, a page begins with everything since 1900. A phone has less room for dots. */
export function firstPeriod(catalogue: Catalogue, now: number, isPhone: boolean): Period {
  const has = (period: Period) => inPeriod(catalogue, period, now).length >= FEW;
  if (!has("10y")) return "all";
  return isPhone && has("1y") ? "1y" : "10y";
}
