import { versionOf } from "../../../data/version.ts";
import { listOf } from "../../../regions/lists.ts";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";

export const dynamic = "force-dynamic";

export type Newest = { asOf: number; isLive: boolean; version: string };

/** Small, so an open page can ask every minute whether anything changed. */
export async function GET(_: Request, { params }: { params: Promise<SiteParams> }) {
  const { catalogue, asOf, isLive } = await (await listOf((await siteOf(params)).region)).load();
  return Response.json({ asOf, isLive, version: versionOf(catalogue) } satisfies Newest, {
    headers: { "Cache-Control": "no-store" },
  });
}
