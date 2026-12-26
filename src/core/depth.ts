export type DepthKind = "shallow" | "middle" | "deep";

/** Under 30 km, 30 to 70 km, over 70 km. */
export const DEPTHS: readonly DepthKind[] = ["shallow", "middle", "deep"];

export function depthKind(depth: number): DepthKind {
  if (depth < 30) return "shallow";
  return depth <= 70 ? "middle" : "deep";
}
