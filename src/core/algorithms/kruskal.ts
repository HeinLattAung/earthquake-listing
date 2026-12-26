import { UnionFind } from "./union-find.ts";

export type Edge = { from: number; to: number; cost: number };

/** Kruskal's algorithm: the cheapest edges that connect everything that can be connected, without loops. */
export function minimumSpanningForest(nodes: number, edges: readonly Edge[]): Edge[] {
  const groups = new UnionFind(nodes);
  return edges.toSorted((a, b) => a.cost - b.cost).filter((edge) => groups.join(edge.from, edge.to));
}
