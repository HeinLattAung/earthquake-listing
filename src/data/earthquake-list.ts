import type { Catalogue } from "../core/catalogue.ts";
import { DAY, type Earthquake } from "../core/earthquake.ts";
import { findSame, joinLists } from "../core/join.ts";
import type { Region } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { fromRow, type HistoryFile, type HistoryRow, toRow } from "./history.ts";
import { SERVICES, serviceOf } from "./services.ts";
import { type Answer, createSource } from "./source.ts";
import { timeOf } from "./tmd.ts";
import { readUsgs, usgsUrl } from "./usgs.ts";

/** USGS still corrects recent earthquakes, so the last days of the saved file are read again. */
const OVERLAP = 30 * DAY;
/** The second service may be this late before the page says so. */
const LATE = 15 * 60;

export type Loaded = {
  catalogue: Catalogue;
  /** True when USGS answered. False when only the saved file is shown. */
  isLive: boolean;
  /** When the data was read from USGS. */
  asOf: number;
  /** Since then the earthquakes that only the second service lists are missing. Null when none are. */
  gapSince: number | null;
};

/** What the phone app keeps, so that it opens with its last list when there is no connection. */
export type Kept = { asOf: number; rows: HistoryRow[] };

export type List = ReturnType<typeof createList>;

/** The earthquakes of one region: the saved ones since 1900, and what the services answer now. */
export function createList(region: Region, borders: Borders, { savedAt, earthquakes }: HistoryFile) {
  const rows: Catalogue = earthquakes.map(fromRow);
  const liveFrom = savedAt - OVERLAP;

  async function askUsgs(signal: AbortSignal): Promise<Answer> {
    const response = await fetch(usgsUrl(region, liveFrom, undefined, region.lately?.least ?? region.least), {
      cache: "no-store",
      signal,
    });
    if (!response.ok) throw new Error(`USGS answered ${response.status}`);
    return { quakes: readUsgs(await response.json(), region, borders), from: liveFrom };
  }
  const own = rows.filter(({ source }) => !source);
  const usgs = createSource({ name: "USGS", saved: own, savedAt, ask: askUsgs });
  const service = serviceOf(region);
  const official = service
    ? createSource({
        name: SERVICES[service].name,
        saved: rows.filter(({ source }) => source === service),
        savedAt,
        ask: (signal) => SERVICES[service].ask(signal, region, borders, liveFrom),
      })
    : null;
  /** The last list of the second service, with what USGS has too. */
  let listed: Catalogue = official?.saved ?? [];

  async function load(): Promise<Loaded> {
    const [main, second] = await Promise.all([usgs.load(), official?.load()]);
    const { catalogue, isLive, asOf } = main;
    if (!second) return { catalogue, isLive, asOf, gapSince: null };
    listed = second.catalogue;
    const isLate = Date.now() / 1000 - second.completeUntil > LATE;
    return {
      catalogue: joinLists(catalogue, second.catalogue),
      isLive,
      asOf,
      gapSince: isLate ? second.completeUntil : null,
    };
  }

  /**
   * An old link to an earthquake that only the second service listed. When USGS lists it too, its page counts.
   * TMD can correct the time, and with it our id.
   */
  function findRenamed(catalogue: Catalogue, id: string): Earthquake | undefined {
    const known = listed.find((quake) => quake.id === id);
    const time = timeOf(id);
    if (known) return findSame(catalogue, known);
    return time === null ? undefined : catalogue.find((quake) => Math.abs(quake.time - time) <= 30);
  }

  const toKeep = ({ catalogue, asOf }: Loaded): Kept => ({
    asOf,
    rows: catalogue.filter(({ time }) => time >= liveFrom).map(toRow),
  });
  /** The list of an earlier visit counts only until USGS answers, and only when it is newer than the saved file. */
  function startWith({ asOf, rows }: Kept) {
    const live = rows.map(fromRow).filter(({ time }) => time >= liveFrom);
    usgs.startWith({ quakes: live.filter(({ source }) => !source), from: liveFrom }, asOf);
    official?.startWith({ quakes: live.filter(({ source }) => source), from: liveFrom }, asOf);
  }

  return {
    saved: official ? joinLists(own, official.saved) : own,
    savedAt,
    load,
    findRenamed,
    /** How the last request to USGS went. */
    wasLive: () => usgs.wasLive(),
    toKeep,
    startWith,
  };
}
