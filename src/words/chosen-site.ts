import type { RegionId } from "../core/region.ts";
import { type Lang, siteName } from "./langs.ts";

/** A cookie and not the browser's storage, because the server has to know it before it sends a page. */
export const CHOSEN_SITE = "site";
const YEAR = 365 * 86_400;

/** Remembers the country and the language that the visitor chose. The first page opens there from now on. */
export function rememberSite(place: { lang: Lang; region: RegionId }) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${CHOSEN_SITE}=${siteName(place)}; path=/; max-age=${YEAR}; samesite=lax${secure}`;
}
