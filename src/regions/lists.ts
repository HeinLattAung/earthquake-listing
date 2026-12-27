import type { Region, RegionId } from "../core/region.ts";
import type { Borders } from "../core/zone.ts";
import { bordersFrom, type BordersFile } from "../data/borders.ts";
import { createList, type List } from "../data/earthquake-list.ts";
import type { HistoryFile } from "../data/history.ts";

const loading = new Map<RegionId, Promise<List>>();
const loaded = new Map<RegionId, List>();

/** All earthquakes of a region. Large: the website uses it only on the server, and reads only the countries asked for. */
export function listOf(region: Region): Promise<List> {
  let list = loading.get(region.id);
  if (!list) {
    list = read(region);
    loading.set(region.id, list);
    list.then(
      (ready) => loaded.set(region.id, ready),
      () => loading.delete(region.id),
    );
  }
  return list;
}

/** The regions whose last request reached USGS. */
export const liveRegions = () => [...loaded].filter(([, list]) => list.wasLive()).map(([id]) => id);

async function read(region: Region): Promise<List> {
  const { id } = region;
  if (id === "myanmar") return (await import("./myanmar/list.ts")).MYANMAR_LIST;
  if (id === "th") return (await import("./thailand/list.ts")).THAILAND_LIST;
  const { borders, history } = await readFiles(region);
  return createList(region, borders, history);
}

/** What `createList` needs for any country but Myanmar. */
export async function readFiles(region: Region): Promise<{ borders: Borders; history: HistoryFile }> {
  const { id } = region;
  if (id === "th") {
    const [borders, history] = await Promise.all([
      import("./thailand/borders.json"),
      import("./thailand/history.json"),
    ]);
    return { borders: borders.default as unknown as Borders, history: history.default as unknown as HistoryFile };
  }
  const [borders, history] = await Promise.all([
    readBorders(id),
    import(`./world/history/${id}.json`) as Promise<{ default: HistoryFile }>,
  ]);
  const neighbours = await Promise.all(borders.neighbours.map(readBorders));
  return { borders: bordersFrom(borders, region, neighbours), history: history.default };
}

const readBorders = async (id: string) =>
  ((await import(`./world/borders/${id}.json`)) as { default: BordersFile }).default;
