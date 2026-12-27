import { between, type Catalogue, strongest } from "./catalogue.ts";
import type { City } from "./cities.ts";
import { type DepthKind, depthKind } from "./depth.ts";
import type { Earthquake } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";
import type { Region } from "./region.ts";

export const FIRST_YEAR = 1900;
/** "Near" a town on the history page. */
export const NEAR_KM = 100;
export const MAGNITUDES = [4, 5, 6, 7] as const;

export type Sort = "newest" | "strongest";
export type Filters = {
  from: number;
  to: number;
  magnitude: number | null;
  depth: DepthKind | null;
  near: City | null;
  sort: Sort;
};

export const noFilters = (thisYear: number): Filters => ({
  from: FIRST_YEAR,
  to: thisYear,
  magnitude: null,
  depth: null,
  near: null,
  sort: "newest",
});

/** From the address of the page. Anyone can type there, so whatever makes no sense is left out. */
export function readFilters(params: URLSearchParams, towns: readonly City[], thisYear: number): Filters {
  const year = (name: string, usual: number) => {
    const text = params.get(name) ?? "";
    return /^\d{4}$/.test(text) ? Math.min(thisYear, Math.max(FIRST_YEAR, Number(text))) : usual;
  };
  const [from, to] = [year("from", FIRST_YEAR), year("to", thisYear)].sort((a, b) => a - b) as [number, number];
  const depth = params.get("depth");
  const near = params.get("near")?.toLowerCase();
  return {
    from,
    to,
    magnitude: MAGNITUDES.find((magnitude) => String(magnitude) === params.get("magnitude")) ?? null,
    depth: depth === "shallow" || depth === "middle" || depth === "deep" ? depth : null,
    near: towns.find(({ name }) => name.toLowerCase() === near) ?? null,
    sort: params.get("sort") === "strongest" ? "strongest" : "newest",
  };
}

/** Only what differs from usual, so an address without filters stays short. */
export function writeFilters({ from, to, magnitude, depth, near, sort }: Filters, thisYear: number): string {
  const params = new URLSearchParams();
  if (near) params.set("near", near.name);
  if (from !== FIRST_YEAR) params.set("from", String(from));
  if (to !== thisYear) params.set("to", String(to));
  if (magnitude) params.set("magnitude", String(magnitude));
  if (depth) params.set("depth", depth);
  if (sort !== "newest") params.set("sort", sort);
  return params.toString();
}

type Clock = Pick<Region, "hoursAhead">;
const yearStart = (year: number, { hoursAhead }: Clock) => Date.UTC(year, 0, 1) / 1000 - hoursAhead * 3600;

/** The first and the last second of the chosen years, up to now. */
export function yearRange(
  { from, to }: Pick<Filters, "from" | "to">,
  now: number,
  clock: Clock,
): { start: number; end: number } {
  return { start: yearStart(from, clock), end: Math.min(now, yearStart(to + 1, clock) - 1) };
}

/** Newest first, whatever the chosen order. */
export function applyFilters(catalogue: Catalogue, filters: Filters, now: number, clock: Clock): Catalogue {
  const { start, end } = yearRange(filters, now, clock);
  const { magnitude, depth, near } = filters;
  return between(catalogue, start - 1, end).filter(
    (quake) =>
      (magnitude === null || quake.magnitude >= magnitude) &&
      (depth === null || (quake.depth !== null && depthKind(quake.depth) === depth)) &&
      (near === null || distanceKm(near, quake) <= NEAR_KM),
  );
}

export function firstOf(found: Catalogue, sort: Sort, count: number): Earthquake[] {
  return sort === "strongest" ? strongest(found, count) : found.slice(0, count);
}

export type Decade = { from: number; all: number; strong: number };

/** Shows that the list grew, not the number of earthquakes. */
export function countByDecade(catalogue: Catalogue, thisYear: number, clock: Clock): Decade[] {
  const decades: Decade[] = [];
  for (let from = FIRST_YEAR; from <= thisYear; from += 10) {
    const found = between(catalogue, yearStart(from, clock) - 1, yearStart(from + 10, clock) - 1);
    decades.push({ from, all: found.length, strong: found.filter(({ magnitude }) => magnitude >= 6).length });
  }
  return decades;
}
