import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import type { RegionId } from "../../../src/core/region.ts";
import type { Loaded } from "../../../src/data/earthquake-list.ts";
import { useSettings } from "../settings.tsx";
import { keepList, openLastList } from "./last-list.ts";

/** Asks often, but the list reads USGS only once a minute, or after 10 seconds when it failed. */
const EVERY = 10_000;
const seconds = () => Math.floor(Date.now() / 1000);

type List = Loaded & {
  /** When the list last changed. The pictures end here, so they are not drawn again every ten seconds. */
  changedAt: number;
  /** An earthquake that arrived while the app was open. */
  arrived: Earthquake | null;
};
type Quakes = {
  /** Null until USGS answers, or until its answer takes too long. Then the last list is shown. */
  loaded: List | null;
  now: number;
  refresh: () => Promise<void>;
};

const QuakesContext = createContext<Quakes | null>(null);

/** One list for all screens, so they never disagree. */
export function QuakesProvider({ children }: { children: ReactNode }) {
  const { region, list } = useSettings();
  /** By country, because an answer can come after the reader chose another one. */
  const [lists, setLists] = useState<Partial<Record<RegionId, List>>>({});
  const [now, setNow] = useState(seconds);
  const { id } = region;
  const opening = useMemo(() => openLastList(id, list), [id, list]);

  const refresh = useCallback(async () => {
    await opening;
    const next = await list.load();
    keepList(id, list, next);
    setLists((before) => ({ ...before, [id]: follow(before[id] ?? null, next) }));
    setNow(seconds());
  }, [opening, id, list]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    // Only while someone looks at it. This saves battery and mobile data.
    const watch = (state: string) => {
      clearInterval(timer);
      if (state !== "active") return;
      void refresh();
      timer = setInterval(refresh, EVERY);
    };
    watch("active");
    const listening = AppState.addEventListener("change", watch);
    return () => {
      clearInterval(timer);
      listening.remove();
    };
  }, [refresh]);

  return <QuakesContext value={{ loaded: lists[id] ?? null, now, refresh }}>{children}</QuakesContext>;
}

export function useQuakes(): Quakes {
  const quakes = useContext(QuakesContext);
  if (!quakes) throw new Error("QuakesProvider is missing");
  return quakes;
}

/** Keeps the old list when the new one says the same. */
function follow(before: List | null, next: Loaded): List {
  if (before && isSame(before.catalogue, next.catalogue)) return { ...before, ...next, catalogue: before.catalogue };
  const newest = next.catalogue[0];
  const known = before?.catalogue[0];
  // The list also changes when USGS deletes its newest earthquake, or when it answers at last. Those are not arrivals.
  const isArrival = before?.isLive && next.isLive && newest && known && newest.time > known.time;
  return { ...next, changedAt: seconds(), arrived: isArrival ? newest : null };
}

/** Earthquakes from the saved file are the same objects each time. Only the last weeks are really compared. */
const isSame = (a: Catalogue, b: Catalogue) =>
  a.length === b.length && a.every((quake, i) => quake === b[i] || JSON.stringify(quake) === JSON.stringify(b[i]));
