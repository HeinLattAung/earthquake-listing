import { idOfCode } from "../core/region.ts";
import { CHOSEN_SITE } from "../words/chosen-site.ts";
import { type Lang, langsOf, pathIn } from "../words/langs.ts";
import { siteIds } from "./sites.ts";

type Visit = {
  headers: Pick<Headers, "get">;
  /** What the visitor chose before. */
  cookies: { get: (name: string) => { value: string } | undefined };
};

/**
 * Where somebody who opens the first page should be, or null for Myanmar in English, which is that page.
 * A choice made before wins. Without one, it is the country of the IP address, which Vercel tells us,
 * in the language of the browser when the country has it.
 */
export function startOf({ headers, cookies }: Visit): string | null {
  // Only a person who opens the site in a browser. Search engines and chat apps always see the same page.
  if (headers.get("sec-fetch-dest") !== "document" || /bot|crawl|spider/i.test(headers.get("user-agent") ?? "")) {
    return null;
  }
  // "Now" in the menu of Myanmar leads here too, and that must stay Myanmar.
  if (headers.get("sec-fetch-site") === "same-origin") return null;

  const chosen = siteIds.get(cookies.get(CHOSEN_SITE)?.value ?? "");
  if (chosen) return elsewhere(pathIn({ lang: chosen.lang, region: chosen.id }, "/"));

  const region = idOfCode(headers.get("x-vercel-ip-country") ?? "");
  // "en" and "my" are languages of Myanmar.
  if (region !== "myanmar" && (!siteIds.has(region) || ["en", "my"].includes(region))) return null;
  return elsewhere(pathIn({ lang: readsOf(headers, langsOf(region)), region }, "/"));
}

/** The language of the country when the browser prefers it to English. */
function readsOf(headers: Visit["headers"], langs: readonly Lang[]): Lang {
  // Browsers send them in order: "th-TH,th;q=0.9,en;q=0.8".
  const wanted = (headers.get("accept-language") ?? "").toLowerCase().split(",");
  const firsts = wanted.map((each) => langs.find((lang) => new RegExp(`^\\s*${lang}\\b`).test(each)));
  return firsts.find((lang) => lang !== undefined) ?? "en";
}

const elsewhere = (path: string) => (path === "/" ? null : path);
