import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Newest } from "../../app/[site]/newest/route.ts";
import { useWords } from "../../components/words.tsx";
import { pathIn } from "../../words/langs.ts";

const EVERY = 60_000;
/** When the page opened without USGS, its answer may only be some seconds late. */
const EVERY_WITHOUT = 9000;

type Loaded = { now: number; asOf: number; isLive: boolean; version: string };

/**
 * Keeps an open page current: every minute, and at once when the visitor comes back to it.
 * Returns the present time and when USGS was last read.
 */
export function useLive({ now, asOf, isLive, version }: Loaded): { now: number; asOf: number } {
  const router = useRouter();
  const address = pathIn(useWords(), "/newest");
  const [latest, setLatest] = useState({ now, asOf });

  useEffect(() => {
    // The clock of the visitor can be wrong, so it only measures how long the page has been open.
    const opened = Date.now();
    let checked = opened;
    const every = isLive ? EVERY : EVERY_WITHOUT;

    async function check() {
      if (document.visibilityState === "hidden" || Date.now() - checked < every) return;
      checked = Date.now();
      const present = now + Math.round((checked - opened) / 1000);
      setLatest((old) => ({ ...old, now: present }));
      try {
        const response = await fetch(address, { cache: "no-store" });
        if (!response.ok) return;
        const newest = (await response.json()) as Newest;
        if (!newest.isLive || newest.asOf <= asOf) return;
        if (newest.version !== version || !isLive) router.refresh();
        else setLatest({ now: present, asOf: newest.asOf });
      } catch {
        // No connection. The page keeps showing when it last read USGS.
      }
    }

    // Shorter than EVERY, because timers are not exact.
    const timer = setInterval(check, EVERY / 6);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, address, now, asOf, isLive, version]);

  return { now: Math.max(now, latest.now), asOf: Math.max(asOf, latest.asOf) };
}
