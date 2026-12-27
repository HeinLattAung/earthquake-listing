"use client";

import { useRegion, useWords } from "../../components/words.tsx";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "../../components/ui/button.tsx";
import { buttonStyle } from "../../components/ui/button-style.ts";
import { Choice } from "../../components/ui/choice.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import { strongest } from "../../core/catalogue.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { findHeadline } from "../../core/headline.ts";
import { inPeriod, type Period, PERIODS } from "../../core/period.ts";
import { fromRow, type HistoryRow } from "../../data/history.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { DepthLegend } from "../earthquake/depth.tsx";
import { Headline } from "../earthquake/headline.tsx";
import { QuakeDetails } from "../earthquake/quake-details.tsx";
import { QuakeList } from "../earthquake/quake-list.tsx";
import { quakePath } from "../earthquake/quake-path.ts";
import { useCity } from "../earthquake/use-city.ts";
import { YourCity } from "../earthquake/your-city.tsx";
import { PLOT_HEIGHT, plotStyle } from "../plots/axis-layout.ts";
import { AxisPlot } from "../plots/axis-plot.tsx";
import { DepthPlot } from "../plots/depth-plot.tsx";
import { useAddress } from "./use-address.ts";
import { useLive } from "../earthquake/use-live.ts";
import { pathIn } from "../../words/langs.ts";
import { usePeriod } from "./use-period.ts";

const ROWS = 6;

type MainScreenProps = {
  /** The last 10 years, newest first. Never empty. */
  rows: HistoryRow[];
  recentFrom: number;
  now: number;
  asOf: number;
  isLive: boolean;
  /** See `Loaded`. */
  gapSince: number | null;
  version: string;
  initialPeriod: Period;
};

export function MainScreen({ rows, recentFrom, now, asOf, isLive, gapSince, version, initialPeriod }: MainScreenProps) {
  const t = useWords();
  const region = useRegion();
  const recent = useMemo(() => rows.map(fromRow), [rows]);
  const live = useLive({ now, asOf, isLive, version });
  const city = useCity();
  const address = useAddress();
  const selectedId = address.quake;
  const { period, status, catalogue, hasChanged, choose } = usePeriod({
    wanted: address.period ?? initialPeriod,
    initial: initialPeriod,
    recent,
    recentFrom,
    onChoose: (period) => address.set({ period }),
  });
  const [preview, setPreview] = useState<Earthquake | null>(null);
  const arrived = useArrival(recent[0]!);

  const headline = useMemo(() => findHeadline(recent, now)!, [recent, now]);
  const shown = useMemo(() => inPeriod(catalogue, period, now), [catalogue, period, now]);
  const strong = useMemo(() => strongest(shown, ROWS), [shown]);

  // Without a choice, or when the choice is outside the period, the earthquake of the headline is selected.
  const indexOf = (id: string | null) => shown.findIndex((quake) => quake.id === id);
  const chosen = indexOf(selectedId);
  const position = chosen >= 0 ? chosen : indexOf(headline.quake.id);
  const selected = shown[position] ?? headline.quake;
  const marked = preview ?? selected;
  const lead = headline.since.length === 0 ? t.now.theLatest : t.now.strongestThisWeek;

  const select = (quake: Earthquake) => {
    address.set({ quake: quake.id });
    setPreview(null);
  };
  const step = (by: number) => {
    const next = shown[position + by];
    return next && (() => select(next));
  };
  const plot = { quakes: shown, period, city, marked, fades: hasChanged, onPreview: setPreview, onSelect: select };

  return (
    <>
      <Headline
        headline={headline}
        now={live.now}
        note={isLive ? t.now.checked(live.asOf, live.now) : undefined}
        aside={
          <div className="grid gap-4">
            <YourCity quake={headline.quake} />
            <AlertsLink className="justify-self-start md:justify-self-end" />
          </div>
        }
      />

      <div className="wrap">
        {!isLive && (
          <Notice title={t.common.notLive} className="mt-6">
            {t.common.listSavedOn(asOf)}
          </Notice>
        )}
        {gapSince && (
          <Notice title={t.common.gap} className="mt-6">
            {t.common.gapSince(gapSince)}
          </Notice>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 md:py-5">
          <div>
            <h2 className="type-list">{t.now.count(shown.length, period)}</h2>
            <p className="type-small max-w-[62ch] text-soft">{period === "all" ? t.common.incomplete : t.now.mostly}</p>
          </div>
          <Choice
            label={t.now.periodShown}
            name="period"
            options={PERIODS.map((value) => ({ value, label: t.now.periods[value] }))}
            value={status === "loading" ? "all" : period}
            onChange={choose}
          />
        </div>
        <p role="status" className={status === "loading" ? "type-small pb-3 text-soft" : "sr-only"}>
          {status === "loading" ? t.now.loadingHistory : hasChanged && t.now.count(shown.length, period)}
        </p>
        {status === "failed" && (
          <Notice
            kind="problem"
            title={t.common.historyFailed}
            className="mb-4"
            action={
              <Button kind="outline" onClick={() => choose("all")}>
                {t.common.tryAgain}
              </Button>
            }
          >
            {t.common.checkConnection}
          </Notice>
        )}

        <div className="@container">
          <div className={PLOT_HEIGHT} style={plotStyle(region)}>
            <AxisPlot {...plot} now={now} arrived={arrived} />
            <div className="grid gap-x-16 gap-y-5 pt-3 @min-[960px]:grid-cols-[1fr_auto] @min-[700px]:pr-24 @min-[700px]:pl-(--timeline)">
              <QuakeDetails
                quake={marked}
                title={marked.id === headline.quake.id ? lead : undefined}
                city={city}
                isPreview={preview !== null}
                href={quakePath(t, marked)}
                onEarlier={step(1)}
                onLater={step(-1)}
              />
              <DepthLegend />
            </div>
          </div>
        </div>
      </div>

      {region.under && (
        <section className="surface-underground mt-8 pt-8 pb-6 md:mt-12 md:pt-10 md:pb-8">
          <div className="wrap">
            <div className="@container relative">
              <div
                className={
                  t.lang === "my"
                    ? // Burmese needs more lines, and they would cover the plot. Only its empty top is used.
                      "max-w-[44rem] pb-4 @min-[700px]:-mb-16"
                    : "max-w-[25rem] pb-4 @min-[700px]:pointer-events-none @min-[700px]:absolute @min-[700px]:z-1"
                }
              >
                <h2 className="type-section">{t.now.under}</h2>
                <p className="mt-2.5 text-soft">{t.now.underText}</p>
              </div>
              <DepthPlot {...plot} />
            </div>
            <p className="type-small mt-4 max-w-[80ch] text-soft">{t.now.underNote}</p>
          </div>
        </section>
      )}

      <div className="wrap grid gap-9 pt-8 pb-14 md:grid-cols-2 md:gap-16 md:pt-12">
        {shown.length > 0 && (
          <>
            {" "}
            <QuakeList
              title={t.now.latestList}
              quakes={shown.slice(0, ROWS)}
              city={city}
              selectedId={selected.id}
              onSelect={select}
            />
            <QuakeList
              title={t.now.strongestList(period)}
              quakes={strong}
              city={city}
              selectedId={selected.id}
              onSelect={select}
            />
          </>
        )}
        <p className="md:col-span-2">
          <Link href={pathIn(t, "/history")} className={buttonStyle({ kind: "outline" })}>
            {t.now.searchAll}
          </Link>
        </p>
      </div>
    </>
  );
}

/** The earthquake that arrived while the page was open, if any. */
function useArrival(newest: Earthquake): Earthquake | null {
  const [seen, setSeen] = useState({ newest, arrived: null as Earthquake | null });
  if (newest.id !== seen.newest.id) {
    // The list also changes when USGS deletes its newest earthquake. That is not an arrival.
    setSeen({ newest, arrived: newest.time > seen.newest.time ? newest : null });
  }
  return seen.arrived;
}
