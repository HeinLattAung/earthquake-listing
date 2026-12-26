import type { Earthquake } from "../core/earthquake.ts";
import { type Loaded, loadEarthquakes } from "./load-earthquakes.ts";
import { usgsEventUrl } from "./usgs.ts";

/** USGS ids are short: "us7000pn9s", "iscgem907777". */
const ID = /^[a-z0-9_]{4,40}$/i;

export async function findEarthquake(id: string): Promise<Loaded & { quake: Earthquake | null }> {
  const loaded = await loadEarthquakes();
  return { ...loaded, quake: loaded.catalogue.find((quake) => quake.id === id) ?? null };
}

/**
 * An earthquake can get a new id when another network measures it better. USGS still knows the old one,
 * so a link that someone shared in the first minutes keeps working.
 */
export async function findNewId(id: string): Promise<string | null> {
  if (!ID.test(id)) return null;
  try {
    const response = await fetch(usgsEventUrl(id), { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const answer = (await response.json()) as { id?: unknown };
    return typeof answer.id === "string" && answer.id !== id ? answer.id : null;
  } catch {
    return null;
  }
}
