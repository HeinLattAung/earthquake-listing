import type { Catalogue } from "../core/catalogue.ts";
import type { Earthquake } from "../core/earthquake.ts";
import type { Region } from "../core/region.ts";
import { listOf } from "../regions/lists.ts";
import type { Loaded } from "./earthquake-list.ts";
import { askNewId } from "./new-id.ts";

export async function findEarthquake(id: string, region: Region): Promise<Loaded & { quake: Earthquake | null }> {
  const loaded = await (await listOf(region)).load();
  return { ...loaded, quake: loaded.catalogue.find((quake) => quake.id === id) ?? null };
}

export const findNewId = (id: string) => askNewId(id, { next: { revalidate: 3600 } });

/** The earthquake of an old link, under the id it has now. */
export const findRenamed = async (catalogue: Catalogue, id: string, region: Region): Promise<Earthquake | undefined> =>
  (await listOf(region)).findRenamed(catalogue, id);
