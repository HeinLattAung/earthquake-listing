import { usgsEventUrl } from "./usgs.ts";

/** USGS ids are short: "us7000pn9s", "iscgem907777". */
const ID = /^[a-z0-9_]{4,40}$/i;

/**
 * An earthquake can get a new id when another network measures it better. USGS still knows the old one,
 * so a link that someone shared in the first minutes keeps working.
 */
export async function askNewId(id: string, init: RequestInit = {}): Promise<string | null> {
  if (!ID.test(id)) return null;
  try {
    const response = await fetch(usgsEventUrl(id), { ...init, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const answer = (await response.json()) as { id?: unknown };
    return typeof answer.id === "string" && answer.id !== id ? answer.id : null;
  } catch {
    return null;
  }
}
