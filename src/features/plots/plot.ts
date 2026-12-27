import type { DepthKind } from "../../core/depth.ts";
import { depthKind } from "../../core/depth.ts";
import type { Earthquake } from "../../core/earthquake.ts";

export type Size = { width: number; height: number };
export type Dot = { quake: Earthquake; x: number; y: number; r: number; kind: DepthKind | "unknown" };
export type Label = { text: string; x: number; y: number; anchor?: "start" | "middle" | "end"; isYourCity?: boolean };

/** Narrower plots use smaller dots and fewer labels. The same width is used in the class names of the plots. */
export const isNarrow = ({ width }: Size) => width < 700;

/** How far from a dot a finger or pointer may land. */
const REACH = 24;

export const colourOf = (quake: Earthquake) => (quake.depth === null ? "unknown" : depthKind(quake.depth));

export function nearestQuake(dots: readonly Dot[], x: number, y: number): Earthquake | null {
  let nearest: Earthquake | null = null;
  let distance = REACH;
  for (const dot of dots) {
    const away = Math.hypot(dot.x - x, dot.y - y);
    if (away < distance) [nearest, distance] = [dot.quake, away];
  }
  return nearest;
}
