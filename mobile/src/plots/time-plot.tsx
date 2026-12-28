import { useMemo } from "react";
import { View } from "react-native";
import { Line } from "react-native-svg";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import type { Range } from "../../../src/features/plots/axis-layout.ts";
import { useColours } from "../colours.ts";
import { LEGEND_SIDE } from "../now/map-legend.tsx";
import { Button } from "../parts/button.tsx";
import { Phrases } from "../parts/text.tsx";
import { Ring } from "./marks.tsx";
import { Plot, PlotLabel, usePlotWidth } from "./plot.tsx";
import { useWords } from "../settings.tsx";
import { appWords } from "../words.ts";
import { layoutTime } from "./time-layout.ts";

type TimePlotProps = {
  quakes: Catalogue;
  range: Range;
  marked: Earthquake | null;
  view: string;
  fades: boolean;
  onSelect: (quake: Earthquake) => void;
  /** Opens the page of the selected one. */
  onOpen?: (quake: Earthquake) => void;
  isCounted?: boolean;
};

/** When the earthquakes of the map were, and how strong. */
export function TimePlot({ quakes, range, marked, onOpen, isCounted, ...rest }: TimePlotProps) {
  const t = useWords();
  const own = appWords[t.lang];
  const { line, control } = useColours();
  const width = usePlotWidth() - 2 * LEGEND_SIDE;
  const size = useMemo(() => ({ width, height: 220 }), [width]);
  const layout = useMemo(() => layoutTime({ quakes, range, size, t, isCounted }), [quakes, range, size, t, isCounted]);
  const mark = marked && layout.place(marked);
  return (
    <>
      <Phrases kind="strong" style={{ marginTop: 14 }}>
        {own.byTime}
      </Phrases>
      <Plot
        {...rest}
        label={own.byTimeText}
        size={size}
        dots={layout.dots}
        opacity={0.6}
        hasEdge
        ground={
          <>
            {layout.magnitudes.map(({ y, value }) => (
              <Line key={value} x1={layout.left} x2={width} y1={y} y2={y} stroke={line} />
            ))}
            {layout.ticks.map(({ x, text }) => (
              <Line key={text} x1={x} x2={x} y1={layout.floor - 4} y2={layout.floor + 2} stroke={control} />
            ))}
          </>
        }
      >
        {layout.magnitudes.map(({ y, value }) => (
          <PlotLabel key={value} text={t.plain(value)} x={2} y={y + 4} anchor="start" isSoft size={size} />
        ))}
        {layout.ticks.map(({ x, text }) => (
          <PlotLabel key={text} text={text} x={x} y={layout.floor + 17} anchor="middle" isSoft size={size} />
        ))}
        {mark && <Ring {...mark} r={mark.r + 4} />}
      </Plot>
      {/* The headline is out of sight from here. */}
      {marked && (
        <View accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>
          <Phrases kind="strong">{t.describeQuake(marked)}</Phrases>
          <Phrases kind="small" colour="soft">
            {t.formatDay(marked.time)}
          </Phrases>
          {onOpen && (
            <Button isLink onPress={() => onOpen(marked)}>
              {t.common.open}
            </Button>
          )}
        </View>
      )}
    </>
  );
}
