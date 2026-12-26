import { useWords } from "../../components/words.tsx";
import { type ReactNode, type RefObject, useMemo, useRef } from "react";
import type { City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import type { Period } from "../../core/period.ts";
import land from "../../data/land.json" with { type: "json" };
import { type AxisLayout, LAND_ONLY, layoutAxis, type Range } from "./axis-layout.ts";
import { Dots } from "./dots.tsx";
import { layoutLocal, type Span } from "./local-layout.ts";
import { isNarrow, type Size } from "./plot.ts";
import { type PlotEvents, PlotFrame } from "./plot-frame.tsx";
import { useSize } from "./use-size.ts";

/** Known by a name of its own. */
const NAMED = "us7000pn9s";

type SharedProps = PlotEvents & {
  quakes: Catalogue;
  now: number;
  city: City | null;
  marked: Earthquake;
  /** Dots fade in, but not when the page opens. */
  fades: boolean;
};
type AxisPlotProps = SharedProps & {
  period: Period;
  /** An earthquake that arrived while the page was open. */
  arrived: Earthquake | null;
  range?: Range;
  around?: number;
  /** When it changes, the dots fade in. The period, unless given. */
  view?: string;
};

/** The map and the timeline share north to south, so each earthquake appears twice at the same height. */
export function AxisPlot({ quakes, period, now, city, arrived, range, around, view, ...rest }: AxisPlotProps) {
  const t = useWords();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(
    () => size && layoutAxis({ size, quakes, period, now, city, range, around, t }),
    [size, quakes, period, now, city, range, around, t],
  );
  const named = size && !isNarrow(size) && period === "10y" && quakes.find((quake) => quake.id === NAMED);

  return (
    <AxisPicture
      {...rest}
      {...{ frame, size, layout }}
      view={view ?? period}
      label={t.plots.axis}
      waiting={
        <svg viewBox={LAND_ONLY.viewBox} style={LAND_ONLY.style}>
          <path d={land.path} transform={LAND_ONLY.transform} className="fill-land" />
        </svg>
      }
      below={layout && arrived && <Arrival key={arrived.id} {...layout.place(arrived)} />}
      above={
        layout &&
        named && (
          <text
            x={layout.place(named).timeX}
            // Just south of its last aftershocks.
            y={layout.place({ ...named, latitude: 18.3 }).y}
            textAnchor="middle"
            className="plot-label"
          >
            {t.plots.mandalay2025}
          </text>
        )
      }
    />
  );
}

/** The same picture for the surroundings of one earthquake. */
export function LocalPlot({
  quakes,
  centre,
  span,
  now,
  city,
  ...rest
}: SharedProps & { centre: Earthquake; span: Span }) {
  const t = useWords();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(
    () => size && layoutLocal({ size, centre, quakes, span, now, city, t }),
    [size, centre, quakes, span, now, city, t],
  );
  return <AxisPicture {...rest} {...{ frame, size, layout }} view={span.from} label={t.plots.local} />;
}

type AxisPictureProps = PlotEvents & {
  frame: RefObject<HTMLDivElement | null>;
  size: Size | null;
  layout: AxisLayout | null;
  label: string;
  /** When it changes, the dots fade in. */
  view: string;
  marked: Earthquake;
  fades: boolean;
  waiting?: ReactNode;
  below?: ReactNode;
  above?: ReactNode;
};

function AxisPicture({ frame, size, layout, label, view, marked, fades, below, above, ...events }: AxisPictureProps) {
  return (
    <PlotFrame
      {...events}
      frame={frame}
      size={size}
      dots={layout?.dots ?? []}
      label={label}
      className="h-(--plot)"
      ground={
        layout && (
          <>
            {/* An svg inside an svg cuts off what lies outside it. */}
            <svg {...layout.mapWindow}>
              <path d={land.path} transform={layout.land} className="fill-land" />
              {layout.mapWindow && <rect {...layout.mapWindow} strokeWidth={2} className="fill-none stroke-line" />}
            </svg>
            {layout.circle && <ellipse {...layout.circle} strokeWidth={1.5} className="fill-none stroke-ink" />}
            {layout.cityLines.map((line) => (
              <line
                key={line.y}
                x1={line.x1}
                x2={line.x2}
                y1={line.y}
                y2={line.y}
                className={line.isYourCity ? "stroke-control" : "stroke-line"}
              />
            ))}
            {layout.ticks.map(({ x, text }) => (
              <g key={text}>
                <line x1={x} x2={x} y1={layout.floor - 6} y2={layout.floor} className="stroke-control" />
                <text x={x} y={layout.floor + 16} textAnchor="middle" className="fill-soft">
                  {text}
                </text>
              </g>
            ))}
          </>
        )
      }
      canvas={
        size &&
        layout && (
          <Dots
            key={view}
            dots={layout.dots}
            size={size}
            opacity={0.5}
            hasEdge
            className={fades ? "animate-appear" : ""}
          />
        )
      }
      marks={
        layout && (
          <>
            {below}
            <Mark {...layout.place(marked)} />
            {layout.cityLines.map(
              ({ x1, y, isYourCity }) =>
                isYourCity && (
                  <rect
                    key={y}
                    x={x1 - 4}
                    y={y - 4}
                    width={8}
                    height={8}
                    strokeWidth={1.5}
                    className="fill-ink stroke-page"
                  />
                ),
            )}
            {layout.cityLabels.map(({ text, x, y, isYourCity }) => (
              <text
                key={text}
                x={x}
                y={y}
                textAnchor={size && isNarrow(size) ? "start" : "end"}
                className={isYourCity ? "plot-label font-strong" : "plot-label"}
              >
                {text}
              </text>
            ))}
            {above}
          </>
        )
      }
    />
  );
}

type Place = { mapX: number; timeX: number; y: number; r: number };

function Mark({ mapX, timeX, y, r }: Place) {
  const ring = r + 4;
  return (
    <g className="plot-mark" data-testid="axis-mark">
      <circle cx={mapX} cy={y} r={ring} />
      <circle cx={timeX} cy={y} r={ring} />
      <rect x={mapX + ring} y={y - 1} width={Math.max(0, timeX - mapX - 2 * ring)} height={2} />
    </g>
  );
}

/** One ring that grows and disappears, once. */
function Arrival({ mapX, timeX, y, r }: Place) {
  return [mapX, timeX].map((x) => (
    <circle key={x} cx={x} cy={y} r={r + 22} strokeWidth={2} className="animate-arrive fill-none stroke-ink" />
  ));
}
