import type { Metadata } from "next";
import { SiteFooter } from "../../../components/site-footer.tsx";
import { SiteHeader } from "../../../components/site-header.tsx";
import { Notice } from "../../../components/ui/notice.tsx";
import { between } from "../../../core/catalogue.ts";
import { DAY } from "../../../core/earthquake.ts";
import { applyFilters, countByDecade, firstOf, readFilters, writeFilters } from "../../../core/filters.ts";
import { toRow } from "../../../data/history.ts";
import { loadEarthquakes, savedAt } from "../../../data/load-earthquakes.ts";
import { TOWNS } from "../../../data/towns.ts";
import { Decades } from "../../../features/history/decades.tsx";
import { alternatesOf, type Lang, wordsFor } from "../../../words/words.ts";
import { HistoryScreen } from "../../../features/history/history-screen.tsx";

type Props = { params: Promise<{ lang: Lang }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The first rows. The page brings more after it has loaded the rest. */
const ROWS = 50;

async function find(searchParams: Props["searchParams"]) {
  const params = new URLSearchParams();
  // Only the first of each name counts, as in the browser.
  for (const [name, value] of Object.entries(await searchParams)) params.set(name, [value].flat()[0] ?? "");

  const now = Math.floor(Date.now() / 1000);
  const thisYear = new Date((now + 6.5 * 3600) * 1000).getUTCFullYear();
  const filters = readFilters(params, TOWNS, thisYear);
  const loaded = await loadEarthquakes();
  return { ...loaded, now, thisYear, filters, found: applyFilters(loaded.catalogue, filters, now) };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { lang } = await params;
  const t = wordsFor(lang);
  const { filters, found, thisYear } = await find(searchParams);
  const title = t.describeResult(found.length, filters, thisYear);
  const { description } = t.history;
  // Search engines should list the page once, not once for each filter.
  return { title, description, alternates: alternatesOf(lang, "/history"), openGraph: { title, description } };
}

export default async function HistoryPage({ params, searchParams }: Props) {
  const t = wordsFor((await params).lang);
  const { catalogue, isLive, asOf, now, thisYear, filters, found } = await find(searchParams);
  // The saved history has everything older.
  const recentFrom = savedAt - 30 * DAY;

  return (
    <>
      <SiteHeader path="/history" />
      <main id="content">
        {!isLive && (
          <div className="wrap">
            <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>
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
        <Decades decades={countByDecade(catalogue, thisYear)} />
      </main>
      <SiteFooter />
    </>
  );
}
