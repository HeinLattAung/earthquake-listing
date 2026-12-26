import { useWords } from "../../components/words.tsx";
import { useMemo, useRef } from "react";
import type { City } from "../../core/cities.ts";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import type { Period } from "../../core/period.ts";
import land from "../../data/land.json" with { type: "json" };
import { layoutDepth } from "./depth-layout.ts";
import { DepthMark } from "./depth-mark.tsx";
import { Dots } from "./dots.tsx";
import { type PlotEvents, PlotFrame } from "./plot-frame.tsx";
import { useSize } from "./use-size.ts";

type DepthPlotProps = PlotEvents & {
  quakes: Catalogue;
  period: Period;
  city: City | null;
  marked: Earthquake;
  fades: boolean;
};

export function DepthPlot({ quakes, period, city, marked, fades, ...events }: DepthPlotProps) {
  const t = useWords();
  const frame = useRef<HTMLDivElement>(null);
  const size = useSize(frame);
  const layout = useMemo(() => size && layoutDepth({ size, quakes, city, t }), [size, quakes, city, t]);

  return (
    <PlotFrame
      {...events}
      frame={frame}
      size={size}
      dots={layout?.dots ?? []}
      label={t.plots.depth}
      className="h-[22.5rem] @min-[700px]:h-[41rem]"
      ground={
        layout &&
        size && (
          <>
            {layout.depthLines.map(({ y, text }) => (
              <line key={text} x1={0} x2={size.width} y1={y} y2={y} className="stroke-line" />
            ))}
            <path
              d={land.path}
              transform={layout.land}
              vectorEffect="non-scaling-stroke"
              fillOpacity={0.25}
              className="fill-land stroke-land"
            />
          </>
        )
      }
      canvas={
        size &&
        layout && (
          <Dots key={period} dots={layout.dots} size={size} opacity={0.85} className={fades ? "animate-appear" : ""} />
        )
      }
      marks={
        layout && (
          <>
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
                  y={y - 13}
                  textAnchor="middle"
                  className={isYourCity ? "plot-label font-strong" : "plot-label"}
                >
                  {text}
                </text>
              </g>
            ))}
            <DepthMark {...layout.place(marked)} isKnown={marked.depth !== null} />
          </>
        )
      }
    />
  );
}
