import { memo, useLayoutEffect, useRef } from "react";
import type { Dot, Size } from "./plot.ts";

const TOKENS = { shallow: "--shallow", middle: "--middle", deep: "--deep", unknown: "--soft" };

type DotsProps = { dots: readonly Dot[]; size: Size; opacity: number; hasEdge?: boolean; className?: string };

/** On a canvas, because "since 1900" has almost 10,000 dots. Cheap phones cannot handle that many elements. */
export const Dots = memo(function Dots({ dots, size: { width, height }, opacity, hasEdge, className }: DotsProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    const scale = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.scale(scale, scale);

    const style = getComputedStyle(canvas);
    context.lineWidth = 0.75;
    for (const { x, y, r, kind } of dots) {
      context.fillStyle = context.strokeStyle = style.getPropertyValue(TOKENS[kind]);
      context.beginPath();
      context.arc(x, y, r, 0, 2 * Math.PI);
      context.globalAlpha = opacity;
      context.fill();
      context.globalAlpha = 1;
      if (hasEdge) context.stroke();
    }
  }, [dots, width, height, opacity, hasEdge]);

  return <canvas ref={ref} aria-hidden className={className} style={{ width, height }} />;
});
