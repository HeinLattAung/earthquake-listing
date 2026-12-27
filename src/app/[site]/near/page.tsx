import type { Metadata } from "next";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { Notice } from "../../../components/ui/notice.tsx";
import { between } from "../../../core/catalogue.ts";
import { periodStart } from "../../../core/period.ts";
import { toRow } from "../../../data/history.ts";
import { listOf } from "../../../regions/lists.ts";
import { versionOf } from "../../../data/version.ts";
import { NearScreen } from "../../../features/near/near-screen.tsx";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";
import { alternatesOf } from "../../../words/langs.ts";
import { readSearch, type SearchParams } from "../search.ts";

// The answer depends on the minute, so it is never built ahead.
export const dynamic = "force-dynamic";

type Props = { params: Promise<SiteParams>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await siteOf(params);
  const { title, description } = site.t.near;
  return { title, description, alternates: alternatesOf(site, "/near"), openGraph: { title, description } };
}

export default async function NearPage({ params, searchParams }: Props) {
  const { region, t } = await siteOf(params);
  const { catalogue, isLive, asOf, gapSince } = await (await listOf(region)).load();
  // Runs once for each visit, on the server.
  // eslint-disable-next-line react-hooks/purity
  const now = Math.floor(Date.now() / 1000);
  const recentFrom = periodStart("10y", now);

  return (
    <>
      <SiteHeader path="/near" query={(await readSearch(searchParams)).toString()} />
      <main id="content">
        {!isLive && (
          <div className="wrap">
            <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>
          </div>
        )}
        {gapSince && (
          <div className="wrap">
            <Notice title={t.common.gap}>{t.common.gapSince(gapSince)}</Notice>
          </div>
        )}
        <NearScreen
          rows={between(catalogue, recentFrom, now).map(toRow)}
          recentFrom={recentFrom}
          now={now}
          asOf={asOf}
          isLive={isLive}
          version={versionOf(catalogue)}
        />
      </main>
      <SiteFooter />
    </>
  );
}
