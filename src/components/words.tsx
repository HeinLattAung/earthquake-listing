"use client";

import { createContext, type ReactNode, useContext } from "react";
import { type Lang, type Words, wordsFor } from "../words/words.ts";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** The words of the page. Server components use `wordsFor(lang)`. */
export const useWords = (): Words => wordsFor(useContext(LangContext));
