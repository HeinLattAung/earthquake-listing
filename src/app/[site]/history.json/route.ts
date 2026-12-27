import { toRow } from "../../../data/history.ts";
import { listOf } from "../../../regions/lists.ts";
import { allSites, siteOf, type SiteParams } from "../../../regions/sites.ts";

/** Everything since 1900. The page asks for it only when someone wants to see it. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = allSites;

export async function GET(_: Request, { params }: { params: Promise<SiteParams> }) {
  return Response.json((await listOf((await siteOf(params)).region)).saved.map(toRow));
}
