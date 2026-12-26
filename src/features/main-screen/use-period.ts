import { useState } from "react";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Period } from "../../core/period.ts";
import { useHistory } from "../earthquake/use-history.ts";

type PeriodInput = {
  /** From the address of the page. */
  wanted: Period;
  /** Shown while the history loads, or when it cannot be loaded. */
  initial: Period;
  recent: Catalogue;
  recentFrom: number;
  onChoose: (period: Period) => void;
};

/** The page brings the last 10 years. Older earthquakes are fetched when someone first asks for them. */
export function usePeriod({ wanted, initial, recent, recentFrom, onChoose }: PeriodInput) {
  const { all, status, retry } = useHistory({ isWanted: wanted === "all", recent, recentFrom });
  const [hasChanged, setHasChanged] = useState(false);
  const [fallback, setFallback] = useState(wanted === "all" ? initial : wanted);

  function choose(next: Period) {
    if (next !== "all") setFallback(next);
    retry();
    setHasChanged(true);
    onChoose(next);
  }

  return { period: status === "ready" ? wanted : fallback, status, catalogue: all ?? recent, hasChanged, choose };
}
