import { mergeCatalogues, type Catalogue } from "../core/catalogue.ts";
import { DAY } from "../core/earthquake.ts";
import type { Borders } from "../core/zone.ts";
import bordersFile from "./borders.json" with { type: "json" };
import historyFile from "./history.json" with { type: "json" };
import { fromRow, type HistoryFile } from "./history.ts";
import { readUsgs, usgsUrl } from "./usgs.ts";

// TypeScript reads lists in JSON as number[], not as pairs. The files are written by our own scripts.
const borders = bordersFile as unknown as Borders;
const history = historyFile as unknown as HistoryFile;
export const saved: Catalogue = history.earthquakes.map(fromRow);
export const savedAt = history.savedAt;

/** USGS still corrects recent earthquakes, so the last days of the saved file are read again. */
const OVERLAP = 30 * DAY;
/** Longer than this nobody should look at an empty page. USGS is slowest right after a strong earthquake. */
const PATIENCE = 4000;
/** A late answer still helps the next visitor. */
const GIVE_UP_AFTER = 15_000;
const SHARED_FOR = 60_000;
const RETRY_AFTER = 10_000;

export type Loaded = {
  catalogue: Catalogue;
  /** True when USGS answered. False when only the saved file is shown. */
  isLive: boolean;
  /** When the data was read from USGS. */
  asOf: number;
};

let shared: { loading: Promise<Loaded>; until: number } | null = null;
/** The newest list we have, for when USGS does not answer. */
let latest: Loaded = { catalogue: saved, isLive: false, asOf: savedAt };

/**
 * Visitors within the same minute share one request to USGS.
 * The caches of Next.js are not used here: they answer with the old page first and refresh afterwards.
 * After a quiet night, the first person who felt shaking would see yesterday's list.
 */
export function loadEarthquakes(): Promise<Loaded> {
  if (!shared || Date.now() >= shared.until) {
    const current = { loading: load(), until: Date.now() + SHARED_FOR };
    shared = current;
    void current.loading.then(({ isLive }) => {
      if (!isLive) current.until = Date.now() + RETRY_AFTER;
    });
  }
  return shared.loading;
}

function load(): Promise<Loaded> {
  const asking = ask();
  return new Promise((resolve) => {
    const known = () => ({ ...latest, isLive: false });
    const timer = setTimeout(() => {
      console.error("Showing earlier earthquakes: USGS is slow");
      resolve(known());
    }, PATIENCE);
    asking
      .then((loaded) => {
        latest = loaded;
        // If it came too late for this visitor, it is ready for the next one.
        shared = { loading: Promise.resolve(loaded), until: loaded.asOf * 1000 + SHARED_FOR };
        resolve(loaded);
      })
      .catch((error: unknown) => {
        console.error("Showing earlier earthquakes:", error);
        resolve(known());
      })
      .finally(() => clearTimeout(timer));
  });
}

async function ask(): Promise<Loaded> {
  const liveFrom = history.savedAt - OVERLAP;
  const response = await fetch(usgsUrl(liveFrom), {
    cache: "no-store",
    signal: AbortSignal.timeout(GIVE_UP_AFTER),
  });
  if (!response.ok) throw new Error(`USGS answered ${response.status}`);
  const live = readUsgs(await response.json(), borders);
  return { catalogue: mergeCatalogues(saved, live, liveFrom), isLive: true, asOf: Math.floor(Date.now() / 1000) };
}
