import { useEffect, useMemo, useState } from "react";
import { between, type Catalogue } from "../../core/catalogue.ts";
import { useWords } from "../../components/words.tsx";
import { pathIn } from "../../words/langs.ts";
import { fromRow, type HistoryRow } from "../../data/history.ts";

/** By address. Kept while the visitor goes to other pages and back. */
const loaded = new Map<string, Catalogue>();

async function loadHistory(address: string): Promise<Catalogue> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`History answered ${response.status}`);
  return ((await response.json()) as HistoryRow[]).map(fromRow);
}

type HistoryInput = {
  /** Fetches only when someone wants to see it. */
  isWanted: boolean;
  /** What the page brought with it. It is newer than the saved history, so it replaces that part. */
  recent: Catalogue;
  recentFrom: number;
};

/** Every earthquake since 1900, or null while it is not there. */
export function useHistory({ isWanted, recent, recentFrom }: HistoryInput) {
  const address = pathIn(useWords(), "/history.json");
  const [history, setHistory] = useState(loaded.get(address) ?? null);
  const [hasFailed, setHasFailed] = useState(false);
  const isLoading = isWanted && !history && !hasFailed;

  useEffect(() => {
    if (!isLoading) return;
    let isCurrent = true;
    loadHistory(address).then(
      (rows) => {
        loaded.set(address, rows);
        setHistory(rows);
      },
      () => isCurrent && setHasFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, [isLoading, address]);

  const all = useMemo(
    () => history && [...recent, ...between(history, -Infinity, recentFrom)],
    [history, recent, recentFrom],
  );
  const status: "ready" | "loading" | "failed" = !isWanted || history ? "ready" : hasFailed ? "failed" : "loading";
  return { all, status, retry: () => setHasFailed(false) };
}
