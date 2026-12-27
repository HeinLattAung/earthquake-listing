import type { Region, RegionId } from "../core/region.ts";

export type Lang = "en" | "my" | "th";

/** Until a native reader has checked the Thai, the site and the app are without it. The tests switch it on. */
export const HAS_THAI = process.env.NEXT_PUBLIC_THAI === "on";

/**
 * Countries that have a language of their own besides English, and its address.
 * Take a line out and that language is gone from the site, but its words stay.
 */
const OWN_LANGS: Partial<Record<RegionId, { lang: Lang; site: string }>> = {
  myanmar: { lang: "my", site: "my" },
  ...(HAS_THAI && { th: { lang: "th" as const, site: "thai" } }),
};
export const ownLangs = Object.entries(OWN_LANGS).map(([region, own]) => ({ region, ...own! }));

/** The languages of each country, English first. */
export const langsOf = (region: RegionId): readonly Lang[] => {
  const own = OWN_LANGS[region];
  return own ? ["en", own.lang] : ["en"];
};

/** What each language calls itself, for the switch. */
export const LANG_NAMES: Record<Lang, string> = { en: "English", my: "မြန်မာ", th: "ไทย" };

/** Words fit, too: they know both. */
type Place = { lang: Lang; region: RegionId };

/** The name of a site: a country in one language. Myanmar in English is "en", which no address shows. */
export const siteName = ({ lang, region }: Place): string =>
  (lang !== "en" && OWN_LANGS[region]?.site) || (region === "myanmar" ? "en" : region);

/** Myanmar has the short addresses in English. All others begin with their site, like /th, /thai and /my. */
export function pathIn(place: Place, path: string): string {
  const site = siteName(place);
  const start = site === "en" ? "" : `/${site}`;
  return path === "/" && start ? start : start + path;
}

/** Every language of a page, for search engines. */
export const alternatesOf = ({ lang, region }: { lang: Lang; region: Region }, path: string) => ({
  canonical: pathIn({ lang, region: region.id }, path),
  languages: Object.fromEntries(
    langsOf(region.id).map((other) => [other, pathIn({ lang: other, region: region.id }, path)]),
  ),
});
