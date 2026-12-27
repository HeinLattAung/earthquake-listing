import type { Region, RegionId } from "../core/region.ts";

const loading = new Map<RegionId, Promise<Region>>();

/** One file for each country, so that a visitor only gets the towns and the map of one. Always the same promise. */
export function loadRegion(id: RegionId): Promise<Region> {
  let region = loading.get(id);
  if (!region) {
    region = read(id);
    loading.set(id, region);
    // The next visit to the page tries again.
    region.catch(() => loading.delete(id));
  }
  return region;
}

async function read(id: RegionId): Promise<Region> {
  if (id === "myanmar") return (await import("./myanmar/region.ts")).MYANMAR;
  if (id === "th") return (await import("./thailand/region.ts")).THAILAND;
  // scripts/update-world.ts writes them in this form.
  return ((await import(`./world/countries/${id}.json`)) as { default: Region }).default;
}
