import type { Metadata } from "next";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { Notice } from "../../../components/ui/notice.tsx";
import { between } from "../../../core/catalogue.ts";
import { DAY } from "../../../core/earthquake.ts";
import { applyFilters, countByDecade, firstOf, readFilters, writeFilters } from "../../../core/filters.ts";
import { toRow } from "../../../data/history.ts";
import type { Region } from "../../../core/region.ts";
import { momentOf } from "../../../core/time.ts";
import { listOf } from "../../../regions/lists.ts";
import { Decades } from "../../../features/history/decades.tsx";
import { siteOf, type SiteParams } from "../../../regions/sites.ts";
import { alternatesOf } from "../../../words/langs.ts";
import { HistoryScreen } from "../../../features/history/history-screen.tsx";
import { readSearch, type SearchParams } from "../search.ts";

type Props = { params: Promise<SiteParams>; searchParams: SearchParams };

/** The first rows. The page brings more after it has loaded the rest. */
const ROWS = 50;

async function find(searchParams: Props["searchParams"], region: Region) {
  const params = await readSearch(searchParams);
  const now = Math.floor(Date.now() / 1000);
  const thisYear = momentOf(now, region.timeZone).year;
  const filters = readFilters(params, region.towns, thisYear);
  const loaded = await (await listOf(region)).load();
  return { ...loaded, now, thisYear, filters, found: applyFilters(loaded.catalogue, filters, now, region) };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const site = await siteOf(params);
  const { region, t } = site;
  const { filters, found, thisYear } = await find(searchParams, region);
  const title = t.describeResult(found.length, filters, thisYear);
  const { description } = t.history;
  // Search engines should list the page once, not once for each filter.
  return { title, description, alternates: alternatesOf(site, "/history"), openGraph: { title, description } };
}

export default async function HistoryPage({ params, searchParams }: Props) {
  const { region, t } = await siteOf(params);
  const { catalogue, isLive, asOf, gapSince, now, thisYear, filters, found } = await find(searchParams, region);
  // The saved history has everything older.
  const recentFrom = (await listOf(region)).savedAt - 30 * DAY;

  return (
    <>
      <SiteHeader path="/history" query={writeFilters(filters, thisYear)} />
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
        <HistoryScreen
          first={{
            key: writeFilters(filters, thisYear),
            count: found.length,
            rows: firstOf(found, filters.sort, ROWS).map(toRow),
          }}
          recentRows={between(catalogue, recentFrom, now).map(toRow)}
          recentFrom={recentFrom}
          now={now}
          thisYear={thisYear}
        />
        {catalogue.length > 0 && <Decades decades={countByDecade(catalogue, thisYear, region)} />}
      </main>
      <SiteFooter />
    </>
  );
}
