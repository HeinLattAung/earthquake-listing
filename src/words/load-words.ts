import type { Region } from "../core/region.ts";
import type { Words } from "./en.ts";
import type { Lang } from "./langs.ts";

const LANGUAGES: Record<Lang, () => Promise<(region: Region) => Words>> = {
  en: async () => (await import("./en.ts")).en,
  my: async () => (await import("./my.ts")).my,
  th: async () => (await import("./th.ts")).th,
};
const loading = new Map<string, Promise<Words>>();

/** One file for each language, so that a visitor only gets one. Always the same promise, because React compares it. */
export function loadWords(lang: Lang, region: Promise<Region>, id: string): Promise<Words> {
  const key = `${lang} ${id}`;
  let words = loading.get(key);
  if (!words) {
    words = Promise.all([LANGUAGES[lang](), region]).then(([make, loaded]) => make(loaded));
    loading.set(key, words);
    // The next visit to the page tries again.
    words.catch(() => loading.delete(key));
  }
  return words;
}
