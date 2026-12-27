import type { Borders } from "../../../core/zone.ts";
import type { Region } from "../../../core/region.ts";
import type { HistoryFile } from "../../../data/history.ts";
import { readFiles } from "../../../regions/lists.ts";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";

export const dynamic = "force-dynamic";

/** Everything about one country. The phone app keeps it, and asks USGS by itself. */
export type AppFile = { region: Region; borders: Borders; history: HistoryFile };

export async function GET(_: Request, { params }: { params: Promise<SiteParams> }) {
  const { region } = await siteOf(params);
  // It is part of the app.
  if (region.id === "myanmar") return new Response(null, { status: 404 });
  return Response.json({ region, ...(await readFiles(region)) } satisfies AppFile, {
    // Up to 3 MB, so Vercel keeps it. It only changes with the site.
    headers: { "Cache-Control": "public, max-age=0, s-maxage=604800" },
  });
}
