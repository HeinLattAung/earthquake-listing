import { type Catalogue, mergeCatalogues } from "../core/catalogue.ts";

/** Longer than this nobody should look at an empty page. USGS is slowest right after a strong earthquake. */
const PATIENCE = 4000;
/** A late answer still helps the next visitor. */
const GIVE_UP_AFTER = 15_000;
const SHARED_FOR = 60_000;
const RETRY_AFTER = 10_000;

/** Everything a service lists from a time on, newest first. */
export type Answer = { quakes: Catalogue; from: number };

export type Known = {
  catalogue: Catalogue;
  /** True when the service answered. */
  isLive: boolean;
  /** When it was read. */
  asOf: number;
  /** Nothing is missing before this. An answer can begin too late to join the list we had. */
  completeUntil: number;
};

type SourceInput = {
  name: string;
  saved: Catalogue;
  savedAt: number;
  ask: (signal: AbortSignal) => Promise<Answer>;
};

/** One service: what was saved, and what it answers now. */
export function createSource({ name, saved, savedAt, ask }: SourceInput) {
  let shared: { loading: Promise<Known>; until: number } | null = null;
  /** The newest list we have, for when the service does not answer. */
  let latest: Known = { catalogue: saved, isLive: false, asOf: savedAt, completeUntil: savedAt };

  let isLive = false;

  const add = ({ quakes, from }: Answer, asOf: number, isLive: boolean): Known => ({
    catalogue: mergeCatalogues(latest.catalogue, quakes, from),
    isLive,
    asOf,
    completeUntil: from <= latest.completeUntil ? asOf : latest.completeUntil,
  });

  /** An earlier answer, unless what we have is newer. */
  function startWith(answer: Answer, asOf: number) {
    if (asOf > latest.asOf) latest = add(answer, asOf, false);
  }

  /**
   * Visitors within the same minute share one request.
   * The caches of Next.js are not used here: they answer with the old page first and refresh afterwards.
   * After a quiet night, the first person who felt shaking would see yesterday's list.
   */
  function load(): Promise<Known> {
    if (!shared || Date.now() >= shared.until) {
      const current = { loading: askInTime(), until: Date.now() + SHARED_FOR };
      shared = current;
      void current.loading.then(({ isLive }) => {
        if (!isLive) current.until = Date.now() + RETRY_AFTER;
      });
    }
    return shared.loading;
  }

  function askInTime(): Promise<Known> {
    const asking = ask(AbortSignal.timeout(GIVE_UP_AFTER));
    return new Promise((resolve) => {
      const known = () => ({ ...latest, isLive: false });
      const timer = setTimeout(() => {
        console.error(`Showing earlier earthquakes: ${name} is slow`);
        isLive = false;
        resolve(known());
      }, PATIENCE);
      asking
        .then((answer) => {
          isLive = true;
          latest = add(answer, Math.floor(Date.now() / 1000), true);
          // If it came too late for this visitor, it is ready for the next one.
          shared = { loading: Promise.resolve(latest), until: latest.asOf * 1000 + SHARED_FOR };
          resolve(latest);
        })
        .catch((error: unknown) => {
          isLive = false;
          console.error("Showing earlier earthquakes:", error);
          resolve(known());
        })
        .finally(() => clearTimeout(timer));
    });
  }

  return { saved, load, startWith, wasLive: () => isLive };
}
