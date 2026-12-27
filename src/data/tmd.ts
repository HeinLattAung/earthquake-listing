import { mergeCatalogues } from "../core/catalogue.ts";
import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { placeReports, type Report, toNumber } from "./official.ts";
import type { Answer } from "./source.ts";

/** The ten newest. Quick, and without a key. */
export const TMD_FEED = process.env.TMD_FEED_URL ?? "https://earthquake.tmd.go.th/feed/rss_tmd.xml";
const API = process.env.TMD_API_URL ?? "https://data.tmd.go.th/api/DailySeismicEvent/v1/";

/** Every earthquake of this year. It takes about 5 seconds. Null without the key, which TMD gives to each user. */
export function tmdYearUrl(): string | null {
  const { TMD_UID, TMD_KEY } = process.env;
  return TMD_UID && TMD_KEY ? `${API}?${new URLSearchParams({ uid: TMD_UID, ukey: TMD_KEY, format: "json" })}` : null;
}

type Raw = { time: string; magnitude: string; depth: string; latitude: string; longitude: string };

export function readTmdFeed(xml: string, region: Region, borders: Borders): Answer {
  const field = (item: string, name: string) => new RegExp(`<${name}>([^<]*)</${name}>`).exec(item)?.[1] ?? "";
  return read(
    xml
      .split("<item>")
      .slice(1)
      .map((item) => ({
        time: field(item, "tmd:time"),
        magnitude: field(item, "tmd:magnitude"),
        depth: field(item, "tmd:depth"),
        latitude: field(item, "geo:lat"),
        longitude: field(item, "geo:long"),
      })),
    region,
    borders,
  );
}

export function readTmdYear(answer: unknown, region: Region, borders: Borders): Answer {
  const rows = (answer as { DailyEarthquakes?: unknown } | null)?.DailyEarthquakes;
  if (!Array.isArray(rows)) throw new Error("TMD sent an answer without earthquakes");
  return read(
    rows.map((row: Record<string, unknown> | null) => ({
      time: String(row?.DateTimeUTC),
      magnitude: String(row?.Magnitude),
      depth: String(row?.Depth),
      latitude: String(row?.Latitude),
      longitude: String(row?.Longitude),
    })),
    region,
    borders,
  );
}

/** "2026-12-26 16:41:13 UTC" in the feed, "2026-12-26 16:41:13.000" in the list. */
const TIME = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)/;

function read(rows: Raw[], region: Region, borders: Borders): Answer {
  const reports: Report[] = [];
  let from = Infinity;
  for (const row of rows) {
    const digits = TIME.exec(row.time)?.slice(1).join("");
    const [magnitude, latitude, longitude] = [row.magnitude, row.latitude, row.longitude].map(toNumber);
    if (!digits || !magnitude || latitude === undefined || longitude === undefined) continue;
    // The same time gives the same id, because TMD sometimes lists one earthquake twice.
    const id = `tmd${digits}`;
    const time = timeOf(id)!;
    from = Math.min(from, time);
    reports.push({ id, magnitude, time, latitude, longitude, depth: toNumber(row.depth) ?? null });
  }
  if (from === Infinity) throw new Error("TMD sent nothing that can be read");
  return { quakes: placeReports(reports, "tmd", region, borders), from };
}

/** TMD and BMKG give no ids, so ours is the time: "tmd20261226164113". Null for other ids. */
export function timeOf(id: string): number | null {
  const parts = /^(?:tmd|bmkg)(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(id)?.slice(1).map(Number);
  if (!parts) return null;
  const [year, month, day, hour, minute, second] = parts as [number, number, number, number, number, number];
  return Date.UTC(year, month - 1, day, hour, minute, second) / 1000;
}

/** The list of the year is slow, so nobody waits for it this long. It is ready for the next visitor. */
const PATIENCE = 3000;
/** The feed has what is newer. */
const YEAR_FOR = 30 * 60_000;
let year: { asking: Promise<unknown>; until: number } | null = null;

function askYear(): Promise<unknown> {
  const url = tmdYearUrl();
  if (!url) return Promise.resolve(null);
  if (!year || Date.now() >= year.until) {
    const asking = fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) }).then((response) => {
      if (!response.ok) throw new Error(`The list of TMD answered ${response.status}`);
      return response.json() as Promise<unknown>;
    });
    const current = { asking, until: Date.now() + YEAR_FOR };
    year = current;
    asking.catch(() => (current.until = Date.now() + 60_000));
  }
  return year.asking;
}

/** The ten newest of the feed, and all before them from the list of the year. One of the two is enough. */
export async function askTmd(signal: AbortSignal, region: Region, borders: Borders): Promise<Answer> {
  const tooSlow = new Promise<null>((resolve) => setTimeout(resolve, PATIENCE, null));
  const [feed, list] = await Promise.allSettled([
    fetch(TMD_FEED, { cache: "no-store", signal }).then(async (response) => {
      if (!response.ok) throw new Error(`The feed of TMD answered ${response.status}`);
      return readTmdFeed(await response.text(), region, borders);
    }),
    Promise.race([askYear(), tooSlow]).then((answer) => (answer ? readTmdYear(answer, region, borders) : null)),
  ]);
  if (list.status === "rejected") console.error("Only the feed of TMD:", list.reason);
  const all = list.status === "fulfilled" ? list.value : null;
  if (feed.status === "rejected") {
    if (all) return all;
    throw feed.reason;
  }
  if (!all) return feed.value;
  return {
    quakes: mergeCatalogues(all.quakes, feed.value.quakes, feed.value.from),
    from: Math.min(all.from, feed.value.from),
  };
}
