import { useRegion, useWords } from "../../components/words.tsx";
import { useMemo, useRef } from "react";
import type { Catalogue } from "../../core/catalogue.ts";
import type { City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { DepthMark } from "./depth-mark.tsx";
import { Dots } from "./dots.tsx";
import { type PlotEvents, PlotFrame } from "./plot-frame.tsx";
import { layoutSection, sectionHeight } from "./section-layout.ts";
import { useSize } from "./use-size.ts";

type SectionPlotProps = PlotEvents & {
  centre: Earthquake;
  quakes: Catalogue;
  city: City | null;
  marked: Earthquake;
  /** When it changes, the dots fade in. */
  view: string;
  fades: boolean;
};

export function SectionPlot({ centre, quakes, city, marked, view, fades, ...events }: SectionPlotProps) {
  const t = useWords();
  const region = useRegion();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(
    () => size && layoutSection({ size, centre, quakes, city, region, t }),
    [size, centre, quakes, city, region, t],
  );

  return (
    <PlotFrame
      {...events}
      frame={frame}
      size={size}
      dots={layout?.dots ?? []}
      label={t.plots.section}
      height={sectionHeight(quakes)}
      ground={
        layout &&
        size && (
          <>
            {layout.depthLines.map(({ y, text }) => (
              <line key={text} x1={0} x2={size.width} y1={y} y2={y} className="stroke-line" />
            ))}
            <line
              x1={0}
              x2={size.width}
              y1={layout.ground}
              y2={layout.ground}
              strokeWidth={2}
              className="stroke-land"
            />
          </>
        )
      }
      canvas={
        size &&
        layout && (
          <Dots key={view} dots={layout.dots} size={size} opacity={0.72} className={fades ? "animate-appear" : ""} />
        )
      }
      marks={
        layout && (
          <>
            <DepthMark {...layout.place(marked)} isKnown={marked.depth !== null} />
            {layout.depthLines.map(({ y, text }) => (
              <text key={text} x={0} y={y - 6} className="plot-label">
                {text}
              </text>
            ))}
            {layout.cities.map(({ text, x, y, isYourCity }) => (
              <g key={text}>
                <rect x={x - 3} y={y - 3} width={6} height={6} className="fill-ink" />
                <text
                  x={x}
                  y={y - 12}
                  textAnchor="middle"
                  className={isYourCity ? "plot-label font-strong" : "plot-label"}
                >
                  {text}
                </text>
              </g>
            ))}
          </>
        )
      }
    />
  );
}
