import { getLocales } from "expo-localization";
import type { Country as Listed } from "../../../src/core/find-countries.ts";
import { idOfCode, type RegionId } from "../../../src/core/region.ts";
import { askCountry } from "../../../src/data/alerts.ts";
import index from "../../../src/regions/world/index.json" with { type: "json" };

export const COUNTRIES: readonly Listed[] = index;
const PATIENCE = 5000;

/** Where the phone is, as our server sees it from the IP address. Without an answer, the country in the settings of the phone. */
export async function guessCountry(): Promise<RegionId | null> {
  const tooSlow = new Promise<null>((resolve) => setTimeout(resolve, PATIENCE, null));
  const answer = await Promise.race([askCountry().catch(() => null), tooSlow]);
  const id = answer ?? idOfCode(getLocales()[0]?.regionCode ?? "");
  return COUNTRIES.some((country) => country.id === id) ? id : null;
}
