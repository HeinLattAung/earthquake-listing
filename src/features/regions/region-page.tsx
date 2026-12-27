"use client";

import { type ReactNode, use } from "react";
import { PageProvider } from "../../components/words.tsx";
import type { RegionId } from "../../core/region.ts";
import { loadRegion } from "../../regions/load-region.ts";
import type { Lang } from "../../words/langs.ts";
import { loadWords } from "../../words/load-words.ts";

/** Tells everything on the page its country and language. */
export function RegionPage({ id, lang, children }: { id: RegionId; lang: Lang; children: ReactNode }) {
  const region = loadRegion(id);
  // Both are asked for before the page waits for one.
  const words = loadWords(lang, region, id);
  return (
    <PageProvider words={use(words)} region={use(region)}>
      {children}
    </PageProvider>
  );
}
