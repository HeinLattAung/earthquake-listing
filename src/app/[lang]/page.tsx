import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteFooter } from "../../components/site-footer.tsx";
import { SiteHeader } from "../../components/site-header.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import { between } from "../../core/catalogue.ts";
import { findHeadline } from "../../core/headline.ts";
import { periodStart } from "../../core/period.ts";
import { toRow } from "../../data/history.ts";
import { loadEarthquakes } from "../../data/load-earthquakes.ts";
import { versionOf } from "../../data/version.ts";
import { alternatesOf, type Lang, wordsFor } from "../../words/words.ts";
import { MainScreen } from "../../features/main-screen/main-screen.tsx";

// The answer depends on the minute, so it is never built ahead.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { alternates: alternatesOf((await params).lang, "/") };
}

export default async function Page({ params }: Props) {
  const [{ lang }, { catalogue, isLive, asOf }, requested] = await Promise.all([params, loadEarthquakes(), headers()]);
  const t = wordsFor(lang);
  // Runs once for each visit, on the server.
  // eslint-disable-next-line react-hooks/purity
  const now = Math.floor(Date.now() / 1000);
  const isPhone = /Mobi/.test(requested.get("user-agent") ?? "");
  const recentFrom = periodStart("10y", now);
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
            version={versionOf(catalogue)}
            initialPeriod={isPhone ? "1y" : "10y"}
          />
        ) : (
          <div className="wrap py-14">
            <Notice kind="problem" title={t.now.none}>
              {t.now.noneText}
            </Notice>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
