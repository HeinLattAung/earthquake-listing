import { DAY } from "./earthquake.ts";

/** Making one is slow, so each is made once. */
const formats = new Map<string, Intl.DateTimeFormat>();
function formatFor(timeZone: string): Intl.DateTimeFormat {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    formats.set(timeZone, format);
  }
  return format;
}

export type Moment = {
  year: number;
  /** From 0, for lists of names. */
  month: number;
  day: number;
  /** "09:05" */
  clock: string;
};

/** In the time of the region, whatever clock the visitor or the server has. */
export function momentOf(time: number, timeZone: string): Moment {
  const parts = Object.fromEntries(
    formatFor(timeZone)
      .formatToParts(time * 1000)
      .map(({ type, value }) => [type, value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month) - 1,
    day: Number(parts.day),
    clock: `${parts.hour}:${parts.minute}`,
  };
}

export type Unit = "minute" | "hour" | "day" | "month" | "year";

/** The largest unit that still says enough, rounded down. A count of 0 is less than a minute. */
export function spanOf(seconds: number): { count: number; unit: Unit } {
  const of = (unit: Unit, length: number) => ({ count: Math.floor(Math.max(0, seconds) / length), unit });
  if (seconds < 3600) return of("minute", 60);
  if (seconds < DAY) return of("hour", 3600);
  if (seconds < 60 * DAY) return of("day", DAY);
  if (seconds < 730 * DAY) return of("month", 30.44 * DAY);
  return of("year", 365.25 * DAY);
}
