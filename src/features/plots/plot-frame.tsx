import { cn } from "cn";
import { type ReactNode, type RefObject, useRef } from "react";
import type { Earthquake } from "../../core/earthquake.ts";
import { type Dot, nearestQuake, type Size } from "./plot.ts";

export type PlotEvents = {
  /** A mouse previews an earthquake, or null when it leaves. */
  onPreview: (quake: Earthquake | null) => void;
  onSelect: (quake: Earthquake) => void;
};

type PlotFrameProps = PlotEvents & {
  frame: RefObject<HTMLDivElement | null>;
  /** What a screen reader says instead of the picture. */
  label: string;
  size: Size | null;
  dots: readonly Dot[];
  /** Below the dots. */
  ground: ReactNode;
  canvas: ReactNode;
  /** Above the dots. */
  marks: ReactNode;
  className?: string;
  height?: string;
  /** Shown until the size is known, which needs our scripts. On a slow phone that takes seconds. */
  waiting?: ReactNode;
};

/** Ground, dots and marks on top of each other. Everything it shows is also in the lists and the text. */
export function PlotFrame({
  frame,
  label,
  size,
  dots,
  ground,
  canvas,
  marks,
  className,
  height,
  waiting,
  onPreview,
  onSelect,
}: PlotFrameProps) {
  const last = useRef<Earthquake | null>(null);
  const find = (event: { clientX: number; clientY: number }) => {
    const box = frame.current!.getBoundingClientRect();
    return nearestQuake(dots, event.clientX - box.left, event.clientY - box.top);
  };
  const preview = (quake: Earthquake | null) => {
    if (quake === last.current) return;
    last.current = quake;
    onPreview(quake);
  };

  return (
    <div
      ref={frame}
      role="img"
      aria-label={label}
      style={{ height }}
      className={cn("relative cursor-crosshair touch-pan-y select-none [&>*]:absolute [&>*]:inset-0", className)}
      onPointerMove={(event) => event.pointerType === "mouse" && preview(find(event))}
      onPointerLeave={() => preview(null)}
      onClick={(event) => {
        const quake = find(event);
        if (quake) onSelect(quake);
      }}
    >
      {size ? (
        <>
          <svg width={size.width} height={size.height} className="type-plot">
            {ground}
          </svg>
          {canvas}
          <svg width={size.width} height={size.height} className="type-plot">
            {marks}
          </svg>
        </>
      ) : (
        waiting
      )}
    </div>
  );
}
