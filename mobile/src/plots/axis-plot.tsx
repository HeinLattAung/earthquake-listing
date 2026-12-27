import { type ReactNode, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Ellipse, G, Line, Path, Rect } from "react-native-svg";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake, Point } from "../../../src/core/earthquake.ts";
import type { Period } from "../../../src/core/period.ts";
import { type AxisLayout, layoutAxis, plotHeight, type Range } from "../../../src/features/plots/axis-layout.ts";
import { layoutLocal, type Span } from "../../../src/features/plots/local-layout.ts";
import { isNarrow, type Size } from "../../../src/features/plots/plot.ts";
import { useColours } from "../colours.ts";
import { useRegion, useWords } from "../settings.tsx";
import { Arrival, AxisMark } from "./marks.tsx";
import { Plot, PlotLabel, usePlotWidth } from "./plot.tsx";

const clamp = (least: number, value: number, most: number) => Math.min(most, Math.max(least, value));

type SharedProps = {
  quakes: Catalogue;
  now: number;
  city: City | null;
  marked: Earthquake;
  fades: boolean;
  onSelect: (quake: Earthquake) => void;
};
type AxisPlotProps = SharedProps & {
  period: Period;
  /** An earthquake that arrived while the app was open. */
  arrived?: Earthquake | null;
  /** Instead of the period. */
  range?: Range;
  /** Kilometres around the city, drawn as a circle. */
  around?: number;
  /** When it changes, the dots fade in. The period, unless given. */
  view?: string;
};

/**
 * The map and the timeline share north to south, so each earthquake appears twice at the same height.
 * Wide countries have the timeline below, and then both share west to east.
 */
export function AxisPlot({ quakes, period, now, city, arrived, range, around, view, ...rest }: AxisPlotProps) {
  const t = useWords();
  const region = useRegion();
  const width = usePlotWidth();
  const size = useMemo(() => ({ width, height: plotHeight(region, width) }), [region, width]);
  const layout = useMemo(
    () => layoutAxis({ size, quakes, period, now, city, range, around, region, t }),
    [size, quakes, period, now, city, range, around, region, t],
  );
  return (
    <AxisPicture
      {...rest}
      {...{ size, layout }}
      view={view ?? period}
      label={layout.ticks[0]?.y === undefined ? t.plots.axis : t.plots.across}
    >
      {arrived && <Arrival key={arrived.id} {...layout.place(arrived)} />}
    </AxisPicture>
  );
}

type LocalPlotProps = SharedProps & {
  centre: Point & { time?: number };
  span: Span;
  /** From the middle of the map to its edge, in kilometres. */
  reach?: number;
  /** Kilometres around the middle, drawn as a circle. */
  around?: number;
  /** Instead of the name of the city. */
  cityLabel?: string;
  label?: string;
  /** When it changes, the dots fade in. The span, unless given. */
  view?: string;
};

/** The same picture for the surroundings of one place. */
export function LocalPlot(props: LocalPlotProps) {
  const { quakes, centre, span, now, city, reach, around, cityLabel, label, view, ...rest } = props;
  const t = useWords();
  const region = useRegion();
  const width = usePlotWidth();
  const size = useMemo(
    () => ({ width, height: (isNarrow({ width, height: 0 }) ? 0.58 * width : clamp(320, 0.37 * width, 480)) + 32 }),
    [width],
  );
  const layout = useMemo(
    () => layoutLocal({ size, centre, reach, around, quakes, span, now, city, cityLabel, region, t }),
    [size, centre, reach, around, quakes, span, now, city, cityLabel, region, t],
  );
  return <AxisPicture {...rest} {...{ size, layout }} view={view ?? span.from} label={label ?? t.plots.local} />;
}

type AxisPictureProps = {
  size: Size;
  layout: AxisLayout;
  label: string;
  view: string;
  marked: Earthquake;
  fades: boolean;
  onSelect: (quake: Earthquake) => void;
  children?: ReactNode;
};

function AxisPicture({ size, layout, marked, children, ...rest }: AxisPictureProps) {
  const { land: ground, line, control, ink, page } = useColours();
  const region = useRegion();
  const { mapWindow } = layout;
  return (
    <Plot
      {...rest}
      size={size}
      dots={layout.dots}
      opacity={0.5}
      hasEdge
      ground={
        <>
          {!mapWindow && <Path d={region.land} transform={layout.land} fill={ground} />}
          {layout.circle && <Ellipse {...layout.circle} fill="none" stroke={ink} strokeWidth={1.5} />}
          {layout.cityLines.map(({ x1, x2, y, y2 = y, isYourCity }) => (
            <Line key={`${x1} ${y}`} x1={x1} x2={x2} y1={y} y2={y2} stroke={isYourCity ? control : line} />
          ))}
          {layout.ticks.map(({ x, y, text }) =>
            y === undefined ? (
              <Line key={text} x1={x} x2={x} y1={layout.floor - 6} y2={layout.floor} stroke={control} />
            ) : (
              <Line key={text} x1={38} x2={size.width} y1={y} y2={y} stroke={line} />
            ),
          )}
        </>
      }
      under={
        mapWindow && (
          // A picture of its own cuts off the land outside the window.
          <Svg
            width={mapWindow.width}
            height={mapWindow.height}
            viewBox={`${mapWindow.x} ${mapWindow.y} ${mapWindow.width} ${mapWindow.height}`}
            style={{ position: "absolute", left: mapWindow.x, top: mapWindow.y, overflow: "hidden" }}
          >
            <G>
              {region.around && <Path d={region.around} transform={layout.land} fill={ground} fillOpacity={0.45} />}
              <Path d={region.land} transform={layout.land} fill={ground} />
              <Rect {...mapWindow} fill="none" stroke={line} strokeWidth={2} />
            </G>
          </Svg>
        )
      }
    >
      {children}
      {layout.cityLines.map(
        ({ x1, y, isYourCity }) =>
          isYourCity && (
            <View
              key={`${x1} ${y}`}
              style={[styles.city, { left: x1 - 5, top: y - 5, backgroundColor: ink, borderColor: page }]}
            />
          ),
      )}
      {layout.ticks.map(({ x, y, text }) =>
        y === undefined ? (
          <PlotLabel key={text} text={text} x={x} y={layout.floor + 16} anchor="middle" isSoft size={size} />
        ) : (
          <PlotLabel key={text} text={text} x={x} y={y + 4} anchor="start" isSoft size={size} />
        ),
      )}
      {layout.cityLabels.map(({ isYourCity, anchor, ...label }) => (
        <PlotLabel
          key={label.text}
          {...label}
          isStrong={isYourCity}
          anchor={anchor ?? (isNarrow(size) ? "start" : "end")}
          size={size}
        />
      ))}
      {/* Last, so that no name covers the selection. */}
      <AxisMark {...layout.place(marked)} />
    </Plot>
  );
}

const styles = StyleSheet.create({ city: { position: "absolute", width: 10, height: 10, borderWidth: 1.5 } });
