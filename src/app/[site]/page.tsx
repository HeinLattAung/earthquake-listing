import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SiteFooter } from "../../components/site-footer.tsx";
import { SiteHeader } from "../../components/site-header.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import { between } from "../../core/catalogue.ts";
import { findHeadline } from "../../core/headline.ts";
import { firstPeriod, periodStart } from "../../core/period.ts";
import { toRow } from "../../data/history.ts";
import { listOf } from "../../regions/lists.ts";
import { versionOf } from "../../data/version.ts";
import { startOf } from "../../regions/first-page.ts";
import { siteOf, type SiteParams } from "../../regions/sites.ts";
import { type SearchParams } from "./search.ts";
import { alternatesOf } from "../../words/langs.ts";
import { MainScreen } from "../../features/main-screen/main-screen.tsx";

// The answer depends on the minute, so it is never built ahead.
export const dynamic = "force-dynamic";

type Props = { params: Promise<SiteParams>; searchParams: SearchParams };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  return { alternates: alternatesOf(await siteOf(params), "/") };
}

export default async function Page({ params, searchParams }: Props) {
  // Not when a shared link shows a certain earthquake or period.
  if ((await params).site === "en" && Object.keys(await searchParams).length === 0) {
    const start = startOf({ headers: await headers(), cookies: await cookies() });
    if (start) redirect(start);
  }
  const { region, t } = await siteOf(params);
  const [{ catalogue, isLive, asOf, gapSince }, requested] = await Promise.all([
    listOf(region).then((list) => list.load()),
    headers(),
  ]);
  // Runs once for each visit, on the server.
  // eslint-disable-next-line react-hooks/purity
  const now = Math.floor(Date.now() / 1000);
  const isPhone = /Mobi/.test(requested.get("user-agent") ?? "");
  const initialPeriod = firstPeriod(catalogue, now, isPhone);
  const recentFrom = periodStart(initialPeriod === "all" ? "all" : "10y", now);
  const recent = between(catalogue, recentFrom, now);

  return (
    <>
      <SiteHeader path="/" isAlarm={findHeadline(recent, now)?.isStrong} />
      <main id="content">
        {recent.length > 0 ? (
          <MainScreen
            rows={recent.map(toRow)}
            recentFrom={recentFrom}
            now={now}
            asOf={asOf}
            isLive={isLive}
            gapSince={gapSince}
            version={versionOf(catalogue)}
            initialPeriod={initialPeriod}
          />
        ) : (
          <div className="wrap py-14">
            <h1 className="type-headline max-w-[16em]">{t.now.nothingListed}</h1>
            <p className="type-lead mt-3.5 max-w-[62ch] text-soft">{t.now.nothingListedText}</p>
            {!isLive && (
              <Notice title={t.common.notLive} className="mt-7">
                {t.common.listSavedOn(asOf)}
              </Notice>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
