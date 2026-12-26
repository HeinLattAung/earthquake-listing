import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type Filters, readFilters, writeFilters } from "../../core/filters.ts";
import { TOWNS } from "../../data/towns.ts";

/** The address keeps a copy of the filters, so a link or going back shows the same earthquakes. */
export function useFilters(thisYear: number) {
  const params = useSearchParams();
  const [filters, setFilters] = useState(() => readFilters(new URLSearchParams(params), TOWNS, thisYear));

  function change(changes: Partial<Filters>) {
    const next = { ...filters, ...changes };
    setFilters(next);
    const query = writeFilters(next, thisYear);
    history.replaceState(null, "", query ? `?${query}` : location.pathname);
  }
  return { filters, key: writeFilters(filters, thisYear), change };
}
