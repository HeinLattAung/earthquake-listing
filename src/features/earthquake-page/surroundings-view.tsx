"use client";

import { useWords } from "../../components/words.tsx";
import { type CSSProperties, useMemo, useState } from "react";
import { Choice } from "../../components/ui/choice.tsx";
import type { Earthquake } from "../../core/earthquake.ts";
import { FOLLOWED_FOR } from "../../core/surroundings.ts";
import { fromRow, type HistoryRow } from "../../data/history.ts";
import { DepthLegend } from "../earthquake/depth.tsx";
import { QuakeDetails } from "../earthquake/quake-details.tsx";
import { quakePath } from "../earthquake/quake-path.ts";
import { useCity } from "../earthquake/use-city.ts";
import { LocalPlot } from "../plots/axis-plot.tsx";
import { LOCAL_TIMELINE_LEFT, type Span } from "../plots/local-layout.ts";
import { SectionPlot } from "../plots/section-plot.tsx";

type SurroundingsViewProps = {
  id: string;
  /** Everything nearby since 1900, newest first, with the earthquake itself. */
  rows: HistoryRow[];
  /** What belongs to its group, when it is the strongest of one. */
  followers: string[];
  now: number;
};

type View = "after" | "1900";

/** The map, the timeline and the cut through the ground share one selection, as on the main screen. */
export function SurroundingsView({ id, rows, followers, now }: SurroundingsViewProps) {
  const t = useWords();
  const all = useMemo(() => rows.map(fromRow), [rows]);
  const centre = all.find((quake) => quake.id === id)!;
  const until = Math.min(now, centre.time + FOLLOWED_FOR);
  const after = useMemo(() => {
    const group = new Set([id, ...followers]);
    return all.filter((quake) => group.has(quake.id) && quake.time <= until);
  }, [all, id, followers, until]);

  const canFollow = after.length > 1;
  const [view, setView] = useState<View>(canFollow ? "after" : "1900");
  const [hasChanged, setHasChanged] = useState(false);
  const [selectedId, setSelectedId] = useState(id);
  const [preview, setPreview] = useState<Earthquake | null>(null);
  const city = useCity();

  const quakes = view === "after" ? after : all;
  const span = useMemo((): Span => (view === "after" ? { from: "quake", until } : { from: "1900" }), [view, until]);
  const indexOf = (wanted: string) => quakes.findIndex((quake) => quake.id === wanted);
  const position = indexOf(selectedId) >= 0 ? indexOf(selectedId) : indexOf(id);
  const marked = preview ?? quakes[position]!;

  const select = (quake: Earthquake) => {
    setSelectedId(quake.id);
    setPreview(null);
  };
  const step = (by: number) => {
    const next = quakes[position + by];
    return next && (() => select(next));
  };
  const plot = { quakes, centre, city, marked, fades: hasChanged, onPreview: setPreview, onSelect: select };
  const isWholeMonth = until === centre.time + FOLLOWED_FOR;

  return (
    <>
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 md:py-5">
          <div>
            <h2 className="type-list">
              {view === "after" ? t.page.followed(after.length - 1, isWholeMonth) : t.page.hereSince1900(all.length)}
            </h2>
            <p className="type-small max-w-[62ch] text-soft">{view === "after" ? t.page.rule : t.page.within}</p>
          </div>
          {canFollow && (
            <Choice
              label={t.page.shown}
              name="view"
              options={[
                { value: "after", label: t.page.whatFollowed },
                { value: "1900", label: t.common.since1900 },
              ]}
              value={view}
              onChange={(next: View) => {
                setView(next);
                setHasChanged(true);
              }}
            />
          )}
        </div>
        <div className="@container">
          <div
            className="[--plot:calc(58cqw+2rem)] @min-[700px]:[--plot:calc(clamp(20rem,37cqw,30rem)+2rem)]"
            style={{ "--timeline": LOCAL_TIMELINE_LEFT } as CSSProperties}
          >
            <LocalPlot {...plot} span={span} now={now} />
            <div className="grid gap-x-16 gap-y-5 pt-4 @min-[960px]:grid-cols-[1fr_auto] @min-[700px]:pr-24 @min-[700px]:pl-(--timeline)">
              <QuakeDetails
                quake={marked}
                title={marked.id === id ? t.page.thisOne : undefined}
                city={city}
                isPreview={preview !== null}
                href={marked.id === id ? undefined : quakePath(t.lang, marked)}
                onEarlier={step(1)}
                onLater={step(-1)}
              />
              <DepthLegend />
            </div>
          </div>
        </div>
      </div>

      <section className="surface-underground mt-8 py-8 md:mt-12 md:py-10">
        <div className="wrap grid gap-x-16 gap-y-6 lg:grid-cols-[22rem_1fr]">
          <div>
            <h2 className="type-section">{t.page.below}</h2>
            <p className="mt-2.5 max-w-[60ch] text-soft">{t.page.belowText}</p>
          </div>
          <div className="@container">
            <SectionPlot {...plot} view={view} />
          </div>
        </div>
      </section>
    </>
  );
}
