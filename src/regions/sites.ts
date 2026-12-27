import type { Region, RegionId } from "../core/region.ts";
import type { Words } from "../words/en.ts";
import { type Lang, ownLangs } from "../words/langs.ts";
import { loadWords } from "../words/load-words.ts";
import { loadRegion } from "./load-region.ts";
import countries from "./world/index.json" with { type: "json" };

export type Site = { lang: Lang; region: Region; t: Words };

/**
 * The first part of an address says the country and the language. Myanmar in English has none:
 * next.config.ts sends "/history" to "/en/history".
 */
export const siteIds: ReadonlyMap<string, { lang: Lang; id: RegionId }> = new Map<string, { lang: Lang; id: RegionId }>(
  [
    ["en", { lang: "en", id: "myanmar" }],
    ...ownLangs.map(({ region, lang, site }) => [site, { lang, id: region }] as const),
    ...countries.filter(({ id }) => id !== "myanmar").map(({ id }) => [id, { lang: "en" as const, id }] as const),
  ],
);

/** What Next.js gives a page. */
export type SiteParams = { site: string };
/** The layout refuses other values. Only the preview image is asked once without any, when the site is built. */
export async function siteOf(params: SiteParams | Promise<SiteParams>): Promise<Site> {
  const { lang, id } = siteIds.get((await params).site) ?? siteIds.get("en")!;
  const region = loadRegion(id);
  return { lang, region: await region, t: await loadWords(lang, region, id) };
}
export const allSites = () => [...siteIds.keys()].map((site) => ({ site }));
