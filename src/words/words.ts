import type { Region } from "../core/region.ts";
import { en, type Words } from "./en.ts";
import type { Lang } from "./langs.ts";
import { my } from "./my.ts";
import { th } from "./th.ts";

export type { Words };

/**
 * For the app and the server, which bring every language at once.
 * The website uses load-words.ts, so that a page only brings its own.
 */
const LANGUAGES: Record<Lang, (region: Region) => Words> = { en, my, th };

const made = new Map<string, Words>();
/** The same object each time, because React compares it. */
export function wordsFor(lang: Lang, region: Region): Words {
  const key = `${lang} ${region.id}`;
  let words = made.get(key);
  if (!words) {
    words = LANGUAGES[lang](region);
    made.set(key, words);
  }
  return words;
}
