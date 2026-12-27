"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { Region } from "../core/region.ts";
import type { Words } from "../words/en.ts";

type Page = { words: Words; region: Region };
const PageContext = createContext<Page | null>(null);

/** The words and the country of the page. See features/regions, where each country has its own. */
export function PageProvider({ words, region, children }: Page & { children: ReactNode }) {
  return <PageContext value={{ words, region }}>{children}</PageContext>;
}

function usePage(): Page {
  const page = useContext(PageContext);
  if (!page) throw new Error("PageProvider is missing");
  return page;
}

export const useRegion = (): Region => usePage().region;

/** The words of the page. Server components get them from `siteOf(params)`. */
export const useWords = (): Words => usePage().words;
