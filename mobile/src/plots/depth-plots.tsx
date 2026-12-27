import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { Line, Path } from "react-native-svg";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { layoutDepth } from "../../../src/features/plots/depth-layout.ts";
import { isNarrow, type Label, type Size } from "../../../src/features/plots/plot.ts";
import { layoutSection, sectionPixels } from "../../../src/features/plots/section-layout.ts";
import { useColours } from "../colours.ts";
import { useRegion, useWords } from "../settings.tsx";
import { DepthMark } from "./marks.tsx";
import { Plot, PlotLabel, usePlotWidth } from "./plot.tsx";

type SharedProps = {
  quakes: Catalogue;
  city: City | null;
  marked: Earthquake;
  /** When it changes, the dots fade in. */
  view: string;
  fades: boolean;
  onSelect: (quake: Earthquake) => void;
};

/** The country lying flat, with the earthquakes below it. */
export function DepthPlot({ quakes, city, marked, ...rest }: SharedProps) {
  const t = useWords();
  const region = useRegion();
  const colours = useColours();
  const width = usePlotWidth();
  const size = useMemo(() => ({ width, height: isNarrow({ width, height: 0 }) ? 360 : 656 }), [width]);
  const layout = useMemo(() => layoutDepth({ size, quakes, city, region, t }), [size, quakes, city, region, t]);
  return (
    <Plot
      {...rest}
      size={size}
      label={t.plots.depth}
      dots={layout.dots}
      opacity={0.85}
      ground={
        <>
          <DepthLines lines={layout.depthLines} width={width} />
          <Path
            d={region.land}
            transform={layout.land}
            fill={colours.land}
            fillOpacity={0.25}
            stroke={colours.land}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        </>
      }
    >
      <DepthLabels lines={layout.depthLines} cities={layout.cities} size={size} />
      <DepthMark {...layout.place(marked)} isKnown={marked.depth !== null} />
    </Plot>
  );
}

/** A cut through the ground from west to east. Depth and distance have the same scale. */
export function SectionPlot({ centre, quakes, city, marked, ...rest }: SharedProps & { centre: Earthquake }) {
  const t = useWords();
  const region = useRegion();
  const colours = useColours();
  const width = usePlotWidth();
  const size = useMemo(() => ({ width, height: sectionPixels(quakes, width) }), [width, quakes]);
  const layout = useMemo(
    () => layoutSection({ size, centre, quakes, city, region, t }),
    [size, centre, quakes, city, region, t],
  );
  return (
    <Plot
      {...rest}
      size={size}
      label={t.plots.section}
      dots={layout.dots}
      opacity={0.72}
      ground={
        <>
          <DepthLines lines={layout.depthLines} width={width} />
          <Line x1={0} x2={width} y1={layout.ground} y2={layout.ground} stroke={colours.land} strokeWidth={2} />
        </>
      }
    >
      <DepthLabels lines={layout.depthLines} cities={layout.cities} size={size} />
      <DepthMark {...layout.place(marked)} isKnown={marked.depth !== null} />
    </Plot>
  );
}

type Lines = { y: number; text: string }[];

function DepthLines({ lines, width }: { lines: Lines; width: number }) {
  const { line } = useColours();
  return lines.map(({ y, text }) => <Line key={text} x1={0} x2={width} y1={y} y2={y} stroke={line} />);
}

function DepthLabels({ lines, cities, size }: { lines: Lines; cities: Label[]; size: Size }) {
  const { ink } = useColours();
  return (
    <>
      {lines.map(({ y, text }) => (
        <PlotLabel key={text} text={text} x={0} y={y - 6} anchor="start" size={size} />
      ))}
      {cities.map(({ text, x, y }) => (
        <View key={text} style={[styles.city, { left: x - 3, top: y - 3, backgroundColor: ink }]} />
      ))}
      {cities.map(({ text, x, y, isYourCity }) => (
        <PlotLabel key={text} text={text} x={x} y={y - 12} anchor="middle" isStrong={isYourCity} size={size} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({ city: { position: "absolute", width: 6, height: 6 } });
