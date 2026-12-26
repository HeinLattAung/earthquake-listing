import { loadEarthquakes } from "../../data/load-earthquakes.ts";
import { versionOf } from "../../data/version.ts";

export const dynamic = "force-dynamic";

export type Newest = { asOf: number; isLive: boolean; version: string };

/** Small, so an open page can ask every minute whether anything changed. */
export async function GET() {
  const { catalogue, asOf, isLive } = await loadEarthquakes();
  return Response.json({ asOf, isLive, version: versionOf(catalogue) } satisfies Newest, {
    headers: { "Cache-Control": "no-store" },
  });
}
