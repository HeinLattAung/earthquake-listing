"use client";

import { LocateFixed } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type CSSProperties, type ReactNode, useMemo, useRef, useState } from "react";
import { Phrases } from "../../components/phrases.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Choice } from "../../components/ui/choice.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import { SearchField } from "../../components/ui/search-field.tsx";
import { useRegion, useWords } from "../../components/words.tsx";
import type { City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { findTowns } from "../../core/find-towns.ts";
import {
  findAround,
  inOrder,
  coverageOf,
  isCovered,
  type NearChoice,
  nearestOf,
  type Order,
  ORDERS,
  RADII,
  readNear,
  writeNear,
} from "../../core/near.ts";
import { inPeriod, type Period, PERIODS } from "../../core/period.ts";
import { turn } from "../../core/geo.ts";
import { fromRow, type HistoryRow } from "../../data/history.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { DepthLegend } from "../earthquake/depth.tsx";
import { QuakeDetails } from "../earthquake/quake-details.tsx";
import { quakePath } from "../earthquake/quake-path.ts";
import { chooseCity, useCity } from "../earthquake/use-city.ts";
import { useHistory } from "../earthquake/use-history.ts";
import { useLive } from "../earthquake/use-live.ts";
import { LocalPlot } from "../plots/axis-plot.tsx";
import { LOCAL_TIMELINE_LEFT, type Span } from "../plots/local-layout.ts";
import { NearList } from "./near-list.tsx";
import { useHere } from "./use-here.ts";

const PAGE = 20;
/** Above this the visitor should know that the distances are rough. */
const ROUGH_KM = 10;
/** The map shows a little more than the circle. */
const AROUND_CIRCLE = 1.16;

type NearScreenProps = {
  /** The last 10 years, newest first. */
  rows: HistoryRow[];
  recentFrom: number;
  now: number;
  asOf: number;
  isLive: boolean;
  version: string;
};

export function NearScreen({ rows, recentFrom, now, asOf, isLive, version }: NearScreenProps) {
  const t = useWords();
  const region = useRegion();
  const { outline, towns } = coverageOf(region);
  const params = useSearchParams();
  const [choice, setChoice] = useState(() => readNear(new URLSearchParams(params), towns));
  const { here, locate, forget } = useHere();
  const yourCity = useCity();
  const live = useLive({ now, asOf, isLive, version });
  const recent = useMemo(() => rows.map(fromRow), [rows]);
  const { all, status, retry } = useHistory({ isWanted: choice.period === "all", recent, recentFrom });
  const [length, setLength] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Earthquake | null>(null);
  const [hasChanged, setHasChanged] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);

  const isHere = here.status === "found";
  const town = choice.town ?? yourCity;
  const point = isHere ? here.point : null;
  /** The place everything is measured from. The visitor's own location has a word instead of a name. */
  const place = useMemo(
    (): City | null =>
      point ? { name: t.near.you, ...point, longitude: turn(point.longitude, region.box.minlongitude) } : town,
    [point, town, t, region],
  );
  // "Your city" can also be a town that is not covered.
  const isFar = place !== null && !isCovered(place, outline);
  const { radius, order } = choice;
  // Until the older earthquakes are there, or when they do not come, the last 10 years are shown.
  const period: Period = status === "ready" ? choice.period : "10y";

  const found = useMemo(
    () => (place && !isFar ? findAround(inPeriod(all ?? recent, period, now), place, radius) : []),
    [place, isFar, all, recent, period, now, radius],
  );
  const quakes = useMemo(() => found.map(({ quake }) => quake), [found]);
  const listed = useMemo(() => inOrder(found, order), [found, order]);
  const span = useMemo((): Span => ({ from: "period", period }), [period]);

  const latest = found[0];
  const nearest = nearestOf(found);
  const position = Math.max(
    0,
    quakes.findIndex((quake) => quake.id === selectedId),
  );
  const marked = preview ?? quakes[position];

  function change(changes: Partial<NearChoice>) {
    const next = { ...choice, ...changes };
    setChoice(next);
    setLength(PAGE);
    setPreview(null);
    setHasChanged(true);
    const query = writeNear(next);
    history.replaceState(null, "", query ? `?${query}` : location.pathname);
  }
  function chooseTown(name: string) {
    const next = towns.find((each) => t.town(each.name) === name) ?? null;
    forget();
    // Also "Your city" on the other pages.
    chooseCity(region, next?.name ?? "");
    change({ town: next });
  }
  const select = (quake: Earthquake) => {
    setSelectedId(quake.id);
    setPreview(null);
  };
  const step = (by: number) => {
    const next = quakes[position + by];
    return next && (() => select(next));
  };

  const name = place && t.town(place.name);
  const wider = RADII.find((each) => each > radius);
  const sentence =
    !name || isFar
      ? t.near.ask
      : latest
        ? t.near.latest(name, t.page.km(latest.km))
        : t.near.none(name, radius, period);

  return (
    <div className="wrap pb-14">
      <p role="status" className="sr-only">
        {(hasChanged || isHere) && status !== "loading" && sentence}
      </p>
      <h1 ref={title} tabIndex={-1} className="type-headline max-w-[15em] pt-3 outline-none md:pt-6">
        <Phrases>{sentence}</Phrases>
      </h1>
      <div className="type-lead mt-3.5 max-w-[62ch] text-soft">
        {!name || isFar ? (
          <p>
            <Phrases>{t.near.askText}</Phrases>
          </p>
        ) : latest && nearest ? (
          <>
            <p>
              <Phrases>{t.near.what(latest.quake, live.now)}</Phrases>
            </p>
            <p>
              <Phrases>
                {found.length === 1
                  ? t.near.onlyOne(period)
                  : nearest === latest
                    ? t.near.alsoNearest(period)
                    : t.near.nearest(nearest.quake, t.page.km(nearest.km), period)}
              </Phrases>
            </p>
          </>
        ) : (
          <p>{t.near.noneText}</p>
        )}
      </div>
      {place && !isFar && !latest && wider && (
        <Button
          kind="outline"
          className="mt-4"
          onClick={() => {
            change({ radius: wider });
            // This button can go away, and the keyboard focus would go with it.
            title.current!.focus({ preventScroll: true });
          }}
        >
          {t.near.wider(wider)}
        </Button>
      )}

      <div className="grid items-start gap-x-4 gap-y-3 pt-5 pb-5 md:grid-cols-[20rem_auto_1fr] md:pt-7">
        <SearchField
          label={t.near.town}
          listLabel={t.history.suggestions}
          placeholder={t.near.typeTown}
          value={!isHere && town ? t.town(town.name) : ""}
          suggest={(text) => [...new Set(findTowns(towns, text, 6, t.town).map((each) => t.town(each.name)))]}
          noMatch={t.history.noTown}
          onChoose={chooseTown}
        />
        <Button
          kind="outline"
          // Beside the field, not beside its label.
          className="md:mt-7 md:in-[:lang(my)]:mt-8.25 md:in-[:lang(th)]:mt-7.75"
          isWaiting={here.status === "waiting"}
          onClick={() => {
            change({ town: null });
            locate();
          }}
        >
          <LocateFixed aria-hidden className="size-4.5" />
          {t.near.locate}
        </Button>
        <p className="type-small max-w-[36ch] text-soft md:mt-6.5">
          <Phrases>{t.near.privacy}</Phrases>
        </p>
      </div>

      {here.status === "failed" && (
        <Notice kind="problem" title={t.near.failed} className="mb-5">
          {t.near.failedText}
        </Notice>
      )}
      {isFar && <Notice title={t.near.far}>{t.near.farText}</Notice>}
      {isHere && !isFar && here.rough > ROUGH_KM && (
        <Notice title={t.near.rough(Math.round(here.rough))} className="mb-5">
          {t.near.roughText}
        </Notice>
      )}

      {place && !isFar && (
        <>
          <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-line py-4">
            <Labelled text={t.near.radius}>
              <Choice
                label={t.near.radius}
                name="radius"
                options={RADII.map((value) => ({ value: String(value), label: t.plain(value) }))}
                value={String(radius)}
                onChange={(value) => change({ radius: RADII.find((each) => String(each) === value)! })}
              />
            </Labelled>
            <Labelled text={t.near.period}>
              <Choice
                label={t.near.period}
                name="period"
                options={PERIODS.map((value) => ({ value, label: t.now.periods[value] }))}
                value={choice.period}
                onChange={(period: Period) => {
                  retry();
                  change({ period });
                }}
              />
            </Labelled>
          </div>
          <p role="status" className={status === "loading" ? "type-small pb-3 text-soft" : "sr-only"}>
            {status === "loading" && t.now.loadingHistory}
          </p>
          {status === "failed" && (
            <Notice
              kind="problem"
              title={t.common.historyFailed}
              className="mb-4"
              action={
                <Button kind="outline" onClick={retry}>
                  {t.common.tryAgain}
                </Button>
              }
            >
              {t.common.checkConnection}
            </Notice>
          )}
        </>
      )}

      {place && marked && (
        <>
          <div className="@container">
            <div
              className="[--plot:calc(58cqw+2rem)] @min-[700px]:[--plot:calc(clamp(20rem,40cqw,34rem)+2rem)]"
              style={{ "--timeline": LOCAL_TIMELINE_LEFT } as CSSProperties}
            >
              <LocalPlot
                quakes={quakes}
                centre={place}
                reach={radius * AROUND_CIRCLE}
                around={radius}
                span={span}
                view={`${place.latitude} ${place.longitude} ${radius} ${period}`}
                label={t.near.map}
                now={now}
                city={place}
                cityLabel={isHere ? t.near.yourPlace : undefined}
                marked={marked}
                fades={hasChanged}
                onPreview={setPreview}
                onSelect={select}
              />
              <div className="grid gap-x-16 gap-y-5 pt-4 @min-[700px]:pr-24 @min-[700px]:pl-(--timeline) @min-[960px]:grid-cols-[1fr_auto]">
                <QuakeDetails
                  quake={marked}
                  title={marked === latest?.quake ? t.now.theLatest : undefined}
                  city={place}
                  isPreview={preview !== null}
                  href={quakePath(t, marked)}
                  onEarlier={step(1)}
                  onLater={step(-1)}
                />
                <DepthLegend />
              </div>
            </div>
          </div>

          <section className="pt-10 md:pt-14">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-4">
              <h2 className="type-list">
                <Phrases>{t.near.count(found.length, radius, period)}</Phrases>
              </h2>
              <Choice
                label={t.history.order}
                name="order"
                options={ORDERS.map((value) => ({ value, label: t.near.orders[value] }))}
                value={order}
                onChange={(order: Order) => change({ order })}
              />
            </div>
            <AlertsLink className="mb-4" />
            <NearList found={listed.slice(0, length)} />
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-5">
              {length < found.length && (
                <Button kind="outline" onClick={() => setLength(length + PAGE)}>
                  {t.history.showMore(Math.min(PAGE, found.length - length))}
                </Button>
              )}
              <p className="type-small max-w-[62ch] text-soft">
                {period === "all" ? t.common.incomplete : t.now.mostly}
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Labelled({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="grid w-full gap-1 md:w-auto">
      {/* The group has the same name for screen readers. */}
      <span aria-hidden className="font-strong">
        {text}
      </span>
      {children}
    </div>
  );
}
