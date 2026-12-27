import { File, Paths } from "expo-file-system";
import type { AppFile } from "../../../src/app/[site]/app.json/route.ts";
import type { Region, RegionId } from "../../../src/core/region.ts";
import { createList, type List } from "../../../src/data/earthquake-list.ts";
import { MYANMAR_LIST } from "../../../src/regions/myanmar/list.ts";
import { MYANMAR } from "../../../src/regions/myanmar/region.ts";
import { SITE } from "../site.ts";

/** A country, and its earthquakes since 1900. */
export type Country = { region: Region; list: List };

/** It comes with the app, so there is always one that needs no connection. */
export const BUILT_IN: Country = { region: MYANMAR, list: MYANMAR_LIST };

/** The site renews its lists about once a year, and USGS answers what is newer. */
const FRESH_FOR = 60 * 86_400_000;
const PATIENCE = 45_000;

const opened = new Map<RegionId, Country>([[MYANMAR.id, BUILT_IN]]);
const fileOf = (id: RegionId) => new File(Paths.document, `country-${id}.json`);

function use({ region, borders, history }: AppFile): Country {
  const country = { region, list: createList(region, borders, history) };
  opened.set(region.id, country);
  return country;
}

async function download(id: RegionId): Promise<AppFile> {
  const response = await fetch(`${SITE}/${id}/app.json`, { signal: AbortSignal.timeout(PATIENCE) });
  if (!response.ok) throw new Error(`The site answered ${response.status}`);
  const text = await response.text();
  const file = JSON.parse(text) as AppFile;
  if (file.region?.id !== id || !file.borders || !file.history) throw new Error("The site sent something else");
  try {
    await fileOf(id).write(text);
  } catch (error) {
    // A full phone. Then it is loaded again the next time.
    console.error("The country was not kept:", error);
  }
  return file;
}

/** From the phone when it was opened before, or else from our site. */
export async function openCountry(id: RegionId): Promise<Country> {
  const known = opened.get(id);
  if (known) return known;
  const file = fileOf(id);
  if (file.exists) {
    try {
      const country = use(JSON.parse(await file.text()) as AppFile);
      // The new one is used from the next start on, so that nothing changes while somebody reads.
      if (Date.now() - (file.modificationTime ?? 0) > FRESH_FOR) download(id).catch(() => {});
      return country;
    } catch {
      // Cut off while it was written. Loading it again replaces it.
    }
  }
  return use(await download(id));
}
