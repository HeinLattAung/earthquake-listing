"use client";

import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { Button } from "../../components/ui/button.tsx";
import { Choice } from "../../components/ui/choice.tsx";
import { Notice } from "../../components/ui/notice.tsx";
import type { Earthquake } from "../../core/earthquake.ts";
import { applyFilters, firstOf, NEAR_KM, noFilters, type Sort, writeFilters, yearRange } from "../../core/filters.ts";
import { fromRow, type HistoryRow } from "../../data/history.ts";
import { DepthLegend } from "../earthquake/depth.tsx";
import { QuakeDetails } from "../earthquake/quake-details.tsx";
import { QuakeListLoading } from "../earthquake/quake-list.tsx";
import { quakePath } from "../earthquake/quake-path.ts";
import { useCity } from "../earthquake/use-city.ts";
import { useHistory } from "../earthquake/use-history.ts";
import { TIMELINE_LEFT } from "../plots/axis-layout.ts";
import { AxisPlot } from "../plots/axis-plot.tsx";
import { FilterBar } from "./filter-bar.tsx";
import { ResultList } from "./result-list.tsx";
import { useFilters } from "./use-filters.ts";

/** The server sends as many. */
const PAGE = 50;

type HistoryScreenProps = {
  /** What the server found for the address of the page, so there is something to read at once. */
  first: { key: string; count: number; rows: HistoryRow[] };
  /** Newer than the saved history. */
  recentRows: HistoryRow[];
  recentFrom: number;
  now: number;
  thisYear: number;
};

/** Kept for going back from an earthquake: the list must be as long as before, or the place in it is lost. */
let lastLength = { key: "", length: PAGE };

export function HistoryScreen({ first, recentRows, recentFrom, now, thisYear }: HistoryScreenProps) {
  const t = useWords();
  const { filters, key, change } = useFilters(thisYear);
  const yourCity = useCity();
  const recent = useMemo(() => recentRows.map(fromRow), [recentRows]);
  const { all, status, retry } = useHistory({ isWanted: true, recent, recentFrom });
  const [length, setLength] = useState(() => (lastLength.key === key ? lastLength.length : PAGE));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<Earthquake | null>(null);
  const [hasChanged, setHasChanged] = useState(false);

  const found = useMemo(() => all && applyFilters(all, filters, now), [all, filters, now]);
  const firstRows = useMemo(() => first.rows.map(fromRow), [first.rows]);
  const isFirst = first.key === key;
  const rows = useMemo(
    () => (found ? firstOf(found, filters.sort, length) : isFirst ? firstRows : null),
    [found, filters.sort, length, isFirst, firstRows],
  );
  const count = found?.length ?? (isFirst ? first.count : null);
  const range = useMemo(() => yearRange(filters, now), [filters, now]);

  const showMore = () => {
    lastLength = { key, length: length + PAGE };
    setLength(length + PAGE);
  };
  const update = (changes: Parameters<typeof change>[0]) => {
    change(changes);
    setLength(PAGE);
    setPreview(null);
    setHasChanged(true);
  };

  // The selection, or else the first of the list.
  const quakes = found ?? rows ?? [];
  const indexOf = (id: string | null | undefined) => quakes.findIndex((quake) => quake.id === id);
  const chosen = indexOf(selectedId);
  const position = chosen >= 0 ? chosen : indexOf(rows?.[0]?.id);
  const marked = preview ?? quakes[position];
  const select = (quake: Earthquake) => {
    setSelectedId(quake.id);
    setPreview(null);
  };
  const step = (by: number) => {
    const next = found?.[position + by];
    return next && (() => select(next));
  };

  const isFiltered = writeFilters({ ...filters, sort: "newest" }, thisYear) !== "";
  const title = useRef<HTMLHeadingElement>(null);
  const clear = (
    <Button
      kind="text"
      onClick={() => {
        update({ ...noFilters(thisYear), sort: filters.sort });
        // This button goes away, and the keyboard focus would go with it.
        title.current!.focus({ preventScroll: true });
      }}
    >
      {t.history.clear}
    </Button>
  );
  const sentence = count === null ? t.common.loading : t.describeResult(count, filters, thisYear);

  return (
    <div className="wrap">
      <p role="status" className="sr-only">
        {hasChanged && sentence}
      </p>
      <div className="pt-4 md:pt-6">
        <FilterBar filters={filters} thisYear={thisYear} onChange={update} />
      </div>
      {/* Below the filters, because its height changes with them. */}
      <h1 ref={title} tabIndex={-1} className="type-headline max-w-[16.65em] pt-7 outline-none md:pt-9">
        <Phrases>{sentence}</Phrases>
      </h1>
      <div className="flex min-h-11 flex-wrap items-center gap-x-6 pt-2">
        <p className="type-small text-soft">{t.common.incomplete}</p>
        {isFiltered && clear}
      </div>

      {status === "failed" && (
        <Notice
          kind="problem"
          title={t.common.historyFailed}
          className="my-4"
          action={
            <Button kind="outline" onClick={retry}>
              {t.common.tryAgain}
            </Button>
          }
        >
          {t.history.failedText}
        </Notice>
      )}

      {count === 0 ? (
        <Notice title={t.history.nothing} className="mt-6 mb-14">
          {t.history.nothingText}
        </Notice>
      ) : (
        <>
          <div className="@container pt-4">
            <div
              className="[--plot:clamp(24rem,128cqw,28.75rem)] @min-[700px]:[--plot:clamp(37.5rem,52cqw,45rem)]"
              style={{ "--timeline": TIMELINE_LEFT } as CSSProperties}
            >
              {marked ? (
                <>
                  <AxisPlot
                    quakes={found ?? []}
                    period="all"
                    range={range}
                    around={filters.near ? NEAR_KM : undefined}
                    view={key}
                    now={now}
                    city={filters.near ?? yourCity}
                    marked={marked}
                    arrived={null}
                    fades={hasChanged}
                    onPreview={setPreview}
                    onSelect={select}
                  />
                  <div className="grid gap-x-16 gap-y-5 pt-3 @min-[700px]:pr-24 @min-[700px]:pl-(--timeline) @min-[960px]:grid-cols-[1fr_auto]">
                    <QuakeDetails
                      quake={marked}
                      city={filters.near ?? yourCity}
                      isPreview={preview !== null}
                      href={quakePath(t.lang, marked)}
                      onEarlier={step(1)}
                      onLater={step(-1)}
                    />
                    <DepthLegend />
                  </div>
                </>
              ) : (
                <div className="h-(--plot)" />
              )}
            </div>
          </div>

          <section className="pt-10 md:pt-14">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pb-4">
              <h2 className="type-list">
                {filters.sort === "strongest" ? t.history.strongestFirst : t.history.newestFirst}
              </h2>
              <Choice
                label={t.history.order}
                name="sort"
                options={[
                  { value: "newest", label: t.history.newest },
                  { value: "strongest", label: t.history.strongest },
                ]}
                value={filters.sort}
                onChange={(sort: Sort) => update({ sort })}
              />
            </div>
            {rows ? (
              <ResultList quakes={rows} near={filters.near} />
            ) : (
              <QuakeListLoading title={t.common.earthquakes} />
            )}
            {rows && count !== null && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-5">
                {found && rows.length < count && (
                  <Button kind="outline" onClick={showMore}>
                    {t.history.showMore(Math.min(PAGE, count - rows.length))}
                  </Button>
                )}
                <p className="text-soft">{t.history.shown(rows.length, count)}</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
