import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { askJson, placeReports, type Report, toNumber } from "./official.ts";
import type { Answer } from "./source.ts";

/** Its two lists: the 15 latest that people felt, and the 15 latest of magnitude 5 and above. It allows 60 requests a minute. */
const LISTS: string[] = (
  process.env.BMKG_URLS ?? "https://www.bmkg.go.id/publik/gempa/dirasakan https://www.bmkg.go.id/publik/gempa/m5"
).split(" ");

type Row = { DateTime?: unknown; Coordinates?: unknown; Magnitude?: unknown; Kedalaman?: unknown };

export function readBmkg(answers: readonly unknown[], region: Region, borders: Borders): Answer {
  const reports = answers.flatMap((answer) => {
    const rows = (answer as { Infogempa?: { gempa?: unknown } } | null)?.Infogempa?.gempa;
    if (!Array.isArray(rows)) throw new Error("BMKG sent an answer without earthquakes");
    return (rows as (Row | null)[]).flatMap((row) => readRow(row ?? {}) ?? []);
  });
  if (reports.length === 0) throw new Error("BMKG sent nothing that can be read");
  // Everything it will ever give, so nothing is missing before it.
  return { quakes: placeReports(reports, "bmkg", region, borders), from: -Infinity };
}

/** "2026-12-27T04:03:09+00:00", "-3.12,127.17" with the latitude first, "5.2" and "10 km". */
function readRow({ DateTime, Coordinates, Magnitude, Kedalaman }: Row): Report | null {
  const time = Date.parse(String(DateTime)) / 1000;
  const [latitude, longitude] = String(Coordinates).split(",").map(toNumber);
  const magnitude = toNumber(Magnitude);
  if (!Number.isFinite(time) || latitude === undefined || longitude === undefined || !magnitude) return null;
  const digits = new Date(time * 1000).toISOString().slice(0, 19).replace(/\D/g, "");
  // BMKG gives no ids, so ours is the time, as for TMD.
  return {
    id: `bmkg${digits}`,
    magnitude,
    time,
    latitude,
    longitude,
    depth: toNumber(String(Kedalaman).replace(/ km$/, "")) ?? null,
  };
}

/** One of the two lists is enough. */
export async function askBmkg(signal: AbortSignal, region: Region, borders: Borders): Promise<Answer> {
  const asked = await Promise.allSettled(LISTS.map((url) => askJson("BMKG", url, signal)));
  const answers = asked.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : []));
  const [failed] = asked.filter((answer) => answer.status === "rejected");
  if (failed && answers.length === 0) throw failed.reason;
  if (failed) console.error("Only one list of BMKG:", failed.reason);
  return readBmkg(answers, region, borders);
}
