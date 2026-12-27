import { useRegion, useWords } from "../../components/words.tsx";
import { type ReactNode, type RefObject, useMemo, useRef } from "react";
import type { City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Earthquake, Point } from "../../core/earthquake.ts";
import type { Region } from "../../core/region.ts";
import type { Period } from "../../core/period.ts";
import { type AxisLayout, landOnly, layoutAxis, type Placed, type Range } from "./axis-layout.ts";
import { Dots } from "./dots.tsx";
import { layoutLocal, type Span } from "./local-layout.ts";
import { isNarrow, type Size } from "./plot.ts";
import { type PlotEvents, PlotFrame } from "./plot-frame.tsx";
import { useSize } from "./use-size.ts";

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
  const region = useRegion();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(
    () => size && layoutAxis({ size, quakes, period, now, city, range, around, region, t }),
    [size, quakes, period, now, city, range, around, region, t],
  );
  const named = size && !isNarrow(size) && period === "10y" && quakes.find((quake) => quake.id === region.named?.id);

  return (
    <AxisPicture
      {...rest}
      {...{ frame, size, layout }}
      view={view ?? period}
      label={layout?.ticks[0]?.y === undefined ? t.plots.axis : t.plots.across}
      waiting={
        <>
          <Waiting region={region} narrow className="@min-[700px]:hidden" />
          <Waiting region={region} narrow={false} className="@max-[700px]:hidden" />
        </>
      }
      below={layout && arrived && <Arrival key={arrived.id} {...layout.place(arrived)} />}
      above={
        layout &&
        named && (
          <text
            x={layout.place(named).timeX}
            y={layout.place({ ...named, latitude: region.named!.latitude }).y}
            textAnchor="middle"
            className="plot-label"
          >
            {t.plots.named}
          </text>
        )
      }
    />
  );
}

type LocalPlotProps = SharedProps & {
  centre: Point & { time?: number };
  span: Span;
  reach?: number;
  around?: number;
  cityLabel?: string;
  label?: string;
  /** When it changes, the dots fade in. The span, unless given. */
  view?: string;
};

/** The same picture for the surroundings of one place. */
export function LocalPlot(props: LocalPlotProps) {
  const { quakes, centre, span, reach, around, now, city, cityLabel, label, view, ...rest } = props;
  const t = useWords();
  const region = useRegion();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(
    () => size && layoutLocal({ size, centre, reach, around, quakes, span, now, city, cityLabel, region, t }),
    [size, centre, reach, around, quakes, span, now, city, cityLabel, region, t],
  );
  return <AxisPicture {...rest} {...{ frame, size, layout }} view={view ?? span.from} label={label ?? t.plots.local} />;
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
  const region = useRegion();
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
            <svg {...layout.mapWindow} viewBox={layout.mapWindow && boxOf(layout.mapWindow)}>
              {region.around && <path d={region.around} transform={layout.land} className="fill-land opacity-45" />}
              <path d={region.land} transform={layout.land} className="fill-land" />
              {layout.mapWindow && <rect {...layout.mapWindow} strokeWidth={2} className="fill-none stroke-line" />}
            </svg>
            {layout.circle && <ellipse {...layout.circle} strokeWidth={1.5} className="fill-none stroke-ink" />}
            {layout.cityLines.map((line) => (
              <line
                key={`${line.x1} ${line.y}`}
                x1={line.x1}
                x2={line.x2}
                y1={line.y}
                y2={line.y2 ?? line.y}
                className={line.isYourCity ? "stroke-control" : "stroke-line"}
              />
            ))}
            {layout.ticks.map(({ x, y, text }) =>
              y === undefined ? (
                <g key={text}>
                  <line x1={x} x2={x} y1={layout.floor - 6} y2={layout.floor} className="stroke-control" />
                  <text x={x} y={layout.floor + 16} textAnchor="middle" className="fill-soft">
                    {text}
                  </text>
                </g>
              ) : (
                <g key={text}>
                  <line x1={38} x2={size!.width} y1={y} y2={y} className="stroke-line" />
                  <text x={x} y={y + 4} className="fill-soft">
                    {text}
                  </text>
                </g>
              ),
            )}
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
            {layout.cityLabels.map(({ text, x, y, anchor, isYourCity }) => (
              <text
                key={text}
                x={x}
                y={y}
                textAnchor={anchor ?? (size && isNarrow(size) ? "start" : "end")}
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

function Mark({ mapX, timeX, y, timeY, r }: Placed) {
  const ring = r + 4;
  return (
    <g className="plot-mark" data-testid="axis-mark">
      <circle cx={mapX} cy={y} r={ring} />
      <circle cx={timeX} cy={timeY} r={ring} />
      {timeY === y ? (
        <rect x={mapX + ring} y={y - 1} width={Math.max(0, timeX - mapX - 2 * ring)} height={2} />
      ) : (
        <rect x={mapX - 1} y={y + ring} width={2} height={Math.max(0, timeY - y - 2 * ring)} />
      )}
    </g>
  );
}

/** One ring that grows and disappears, once. */
function Arrival({ mapX, timeX, y, timeY, r }: Placed) {
  const places = [
    { x: mapX, y },
    { x: timeX, y: timeY },
  ];
  return places.map((at) => (
    <circle
      key={`${at.x} ${at.y}`}
      cx={at.x}
      cy={at.y}
      r={r + 22}
      strokeWidth={2}
      className="animate-arrive fill-none stroke-ink"
    />
  ));
}

/** So that what is inside keeps the coordinates of the whole picture. */
const boxOf = ({ x, y, width, height }: NonNullable<AxisLayout["mapWindow"]>) => `${x} ${y} ${width} ${height}`;

/** The map alone, where it will be. */
function Waiting({ region, narrow, className }: { region: Region; narrow: boolean; className: string }) {
  const { viewBox, style, transform } = landOnly(region, narrow);
  return (
    <svg viewBox={viewBox} style={style} className={className}>
      {region.around && <path d={region.around} transform={transform} className="fill-land opacity-45" />}
      <path d={region.land} transform={transform} className="fill-land" />
    </svg>
  );
}
