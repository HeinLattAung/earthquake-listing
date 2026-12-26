import { en, type Words } from "./en.ts";
import { my } from "./my.ts";

export type { Words };
export const LANGS = ["en", "my"] as const;
export type Lang = (typeof LANGS)[number];

export const wordsFor = (lang: Lang): Words => (lang === "my" ? my : en);

/** English pages have the short addresses, Burmese pages begin with /my. */
export const pathIn = (lang: Lang, path: string) => (lang === "en" ? path : path === "/" ? "/my" : `/my${path}`);

/** Every language of a page, for search engines. */
export const alternatesOf = (lang: Lang, path: string) => ({
  canonical: pathIn(lang, path),
  languages: Object.fromEntries(LANGS.map((other) => [other, pathIn(other, path)])),
});
