import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { askJson, placeReports, type Report, toNumber } from "./official.ts";
import type { Answer } from "./source.ts";

/** What people in Japan felt in the last 30 days or so. JMA has no list of what came before. */
const LIST = process.env.JMA_URL ?? "https://www.jma.go.jp/bosai/quake/data/list.json";

/** One earthquake has several reports: first only where it was felt, then its place, then corrections. */
type Row = {
  /** Of the earthquake: "20261227132355". It stays the same in all reports. */
  eid?: unknown;
  /** When the report was sent: "20261227132633". */
  ctt?: unknown;
  /** When the ground moved, but only to the minute: "2026-12-27T13:23:00+09:00". */
  at?: unknown;
  cod?: unknown;
  mag?: unknown;
  /** "取消" takes everything back. */
  ift?: unknown;
};

export function readJma(answer: unknown, region: Region, borders: Borders): Answer {
  if (!Array.isArray(answer)) throw new Error("JMA sent an answer without earthquakes");
  const newestFirst = (answer as (Row | null)[])
    .filter((row): row is Row & { eid: string } => typeof row?.eid === "string" && /^\d{14}$/.test(row.eid))
    .sort((a, b) => String(b.ctt).localeCompare(String(a.ctt)));
  const reports = new Map<string, Report>();
  const cancelled = new Set<string>();
  for (const row of newestFirst) {
    // Older reports of the same earthquake do not count.
    if (reports.has(row.eid) || cancelled.has(row.eid)) continue;
    if (row.ift === "取消") cancelled.add(row.eid);
    const report = readRow(row);
    if (report && !cancelled.has(row.eid)) reports.set(row.eid, report);
  }
  if (reports.size === 0) throw new Error("JMA sent nothing that can be read");
  // Everything it will ever give, so nothing is missing before it.
  return { quakes: placeReports([...reports.values()], "jma", region, borders), from: -Infinity };
}

function readRow({ eid, at, cod, mag }: Row & { eid: string }): Report | null {
  const place = readPosition(String(cod));
  const magnitude = toNumber(mag);
  const time = Date.parse(String(at)) / 1000;
  return place && magnitude && Number.isFinite(time) ? { id: `jma${eid}`, magnitude, time, ...place } : null;
}

/**
 * Latitude, longitude and the depth in metres: "+32.4+130.5-10000/".
 * Corrections have degrees and minutes in one number: "+4341.3+14658.7-52000/" is 43°41.3′ N.
 */
export function readPosition(cod: string): Pick<Report, "latitude" | "longitude" | "depth"> | null {
  const parts = /^([+-])(\d{2})(\d{2})?(\.\d+)?([+-])(\d{3})(\d{2})?(\.\d+)?([+-]\d+)?\/$/.exec(cod);
  if (!parts) return null;
  const degrees = (sign: string, whole: string, minutes = "", rest = "") =>
    (sign === "-" ? -1 : 1) * (minutes ? Number(whole) + Number(minutes + rest) / 60 : Number(whole + rest));
  return {
    latitude: degrees(parts[1]!, parts[2]!, parts[3], parts[4]),
    longitude: degrees(parts[5]!, parts[6]!, parts[7], parts[8]),
    depth: parts[9] ? 0 - Number(parts[9]) / 1000 : null,
  };
}

export const askJma = async (signal: AbortSignal, region: Region, borders: Borders): Promise<Answer> =>
  readJma(await askJson("JMA", LIST, signal), region, borders);
