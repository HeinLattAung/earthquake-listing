import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "../../../../components/site-footer.tsx";
import { SiteHeader } from "../../../../components/site-header.tsx";
import { Notice } from "../../../../components/ui/notice.tsx";
import { buttonStyle } from "../../../../components/ui/button-style.ts";
import { strongest } from "../../../../core/catalogue.ts";
import { DAY } from "../../../../core/earthquake.ts";
import { nearestTown } from "../../../../core/find-towns.ts";
import { isAlarming } from "../../../../core/headline.ts";
import { findGroup, nearby } from "../../../../core/surroundings.ts";
import { findEarthquake, findNewId, findRenamed } from "../../../../data/find-earthquake.ts";
import { toRow } from "../../../../data/history.ts";
import { BRAND } from "../../../../words/brand.ts";
import { SERVICES } from "../../../../data/services.ts";
import { Banner } from "../../../../features/earthquake/headline.tsx";
import { QuakeList } from "../../../../features/earthquake/quake-list.tsx";
import { quakePath } from "../../../../features/earthquake/quake-path.ts";
import { siteOf, type SiteParams } from "../../../../regions/sites.ts";
import { alternatesOf, pathIn } from "../../../../words/langs.ts";
import { When } from "../../../../features/earthquake/when.tsx";
import { YourCity } from "../../../../features/earthquake/your-city.tsx";
import { CityDistances } from "../../../../features/earthquake-page/city-distances.tsx";
import { Facts } from "../../../../features/earthquake-page/facts.tsx";
import { ShareButton } from "../../../../features/earthquake-page/share-button.tsx";
import { SurroundingsView } from "../../../../features/earthquake-page/surroundings-view.tsx";

type Props = { params: Promise<SiteParams & { id: string }> };

const ROWS = 6;
/** Fresh memories are the useful ones. */
const FEEL_REPORTS_FOR = 30 * DAY;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, ...rest } = await params;
  const site = await siteOf(rest);
  const { region, t } = site;
  const { quake } = await findEarthquake(id, region);
  if (!quake) return { title: t.page.notFound };
  const title = t.describeQuake(quake);
  const description = t.page.description(quake);
  const alternates = alternatesOf(site, `/earthquake/${quake.id}`);
  return {
    title,
    description,
    alternates,
    openGraph: { type: "article", siteName: BRAND, title, description, url: alternates.canonical },
    twitter: { card: "summary_large_image" },
  };
}

export default async function EarthquakePage({ params }: Props) {
  const { id, ...rest } = await params;
  const site = await siteOf(rest);
  const { region, t } = site;
  const { quake, catalogue, isLive, asOf } = await findEarthquake(id, region);
  if (!quake) {
    const same = await findRenamed(catalogue, id, region);
    if (same) redirect(quakePath(t, same));
    const newId = await findNewId(id);
    if (newId && catalogue.some((other) => other.id === newId)) redirect(quakePath(t, { id: newId }));
    notFound();
  }

  // Runs once for each visit, on the server.
  // eslint-disable-next-line react-hooks/purity
  const now = Math.floor(Date.now() / 1000);
  const isAlarm = isAlarming(quake, now);
  const around = nearby(catalogue, quake);
  const group = findGroup(catalogue, quake);
  const followers = group?.main.id === quake.id ? group.after : [];
  const position =
    quake.zone === "offshore"
      ? t.page.position.offshore
      : quake.nearBorder
        ? t.page.position.border
        : quake.zone === "abroad"
          ? t.page.position.abroad
          : null;
  const town = nearestTown(region.towns, quake);
  const usgs = `https://earthquake.usgs.gov/earthquakes/eventpage/${quake.id}`;

  return (
    <>
      <SiteHeader path={`/earthquake/${quake.id}`} isAlarm={isAlarm} />
      <main id="content">
        <Banner title={t.describeQuake(quake)} isAlarm={isAlarm} aside={<YourCity quake={quake} />}>
          <When time={quake.time} now={now} /> {position}
        </Banner>

        <div className="wrap">
          {!isLive && (
            <Notice title={t.common.notLive} className="mb-6">
              {t.page.savedOn(asOf)}
            </Notice>
          )}
          <div className="mt-4 mb-8 flex flex-wrap items-center gap-x-7 gap-y-1">
            <ShareButton title={t.describeQuake(quake)} />
            {quake.source ? (
              <a
                href={SERVICES[quake.source].page(quake)}
                hrefLang={SERVICES[quake.source].lang}
                className={buttonStyle({ kind: "text" })}
              >
                {t.page.moreAtService}
              </a>
            ) : (
              <>
                {quake.time > now - FEEL_REPORTS_FOR && (
                  <a href={`${usgs}/tellus`} className={buttonStyle({ kind: "text" })}>
                    {t.page.tellUsgs}
                  </a>
                )}
                <a href={usgs} className={buttonStyle({ kind: "text" })}>
                  {t.page.moreAtUsgs}
                </a>
              </>
            )}
          </div>
          <Facts quake={quake} around={around} group={group} t={t} />
        </div>

        <div className="mt-6 md:mt-10">
          <SurroundingsView
            // Another earthquake starts with its own selection.
            key={quake.id}
            id={quake.id}
            rows={around.map(toRow)}
            followers={followers.map((other) => other.id)}
            now={now}
          />
        </div>

        <div className="wrap grid gap-9 pt-8 pb-14 md:grid-cols-2 md:gap-16 md:pt-12">
          {followers.length > 0 ? (
            <QuakeList title={t.page.strongestFollowed} quakes={strongest(followers, ROWS)} />
          ) : (
            <QuakeList
              title={t.page.strongestNearby}
              quakes={strongest(
                around.filter((other) => other.id !== quake.id),
                ROWS,
              )}
              empty={<Notice title={t.page.noOther} />}
            />
          )}
          <CityDistances quake={quake} />
          {town && (
            <p className="md:col-span-2">
              <Link
                href={`${pathIn(t, "/history")}?near=${encodeURIComponent(town.name)}`}
                className={buttonStyle({ kind: "text" })}
              >
                {t.page.allNear(t.town(town.name))}
              </Link>
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
