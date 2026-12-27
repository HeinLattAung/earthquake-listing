import { breadthFirst } from "./algorithms/breadth-first.ts";
import { type Edge, minimumSpanningForest } from "./algorithms/kruskal.ts";
import type { Catalogue } from "./catalogue.ts";
import { DAY, type Earthquake } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";

export type Sequence = {
  /** The strongest earthquake of the group. */
  main: Earthquake;
  /** The others, nearest links first. `steps` counts the links back to the main earthquake. */
  others: { quake: Earthquake; steps: number }[];
};

/**
 * How far and how long an earthquake can be followed by others: Gardner and Knopoff, 1974.
 * It is a common rule of thumb, not proof that one earthquake caused another.
 */
export function reach(magnitude: number): { km: number; seconds: number } {
  const days = magnitude >= 6.5 ? 10 ** (0.032 * magnitude + 2.7389) : 10 ** (0.5409 * magnitude - 0.547);
  return { km: 10 ** (0.1238 * magnitude + 0.983), seconds: days * DAY };
}

/** Groups earthquakes that follow each other closely in place, depth and time. Largest main earthquake first. */
export function findSequences(catalogue: Catalogue, smallest = 3): Sequence[] {
  const quakes = catalogue.toReversed();
  const links = minimumSpanningForest(quakes.length, possibleLinks(quakes));

  const neighbours = quakes.map((): number[] => []);
  for (const { from, to } of links) {
    neighbours[from]!.push(to);
    neighbours[to]!.push(from);
  }

  const sequences: Sequence[] = [];
  const done = new Set<number>();
  const strongestFirst = [...quakes.keys()].sort((a, b) => quakes[b]!.magnitude - quakes[a]!.magnitude || a - b);
  // Going from strong to weak, the first member met in each group is its main earthquake.
  for (const main of strongestFirst) {
    if (done.has(main)) continue;
    const group = breadthFirst(main, (node) => neighbours[node]!);
    for (const node of group.keys()) done.add(node);
    if (group.size < smallest) continue;
    group.delete(main);
    sequences.push({
      main: quakes[main]!,
      others: [...group].map(([node, steps]) => ({ quake: quakes[node]!, steps })),
    });
  }
  return sequences;
}

/** Cost 0 is the same place and time, cost 1 is the edge of what the earlier earthquake reaches. */
function possibleLinks(oldestFirst: Catalogue): Edge[] {
  const edges: Edge[] = [];
  oldestFirst.forEach((earlier, from) => {
    const { km, seconds } = reach(earlier.magnitude);
    for (let to = from + 1; to < oldestFirst.length; to++) {
      const later = oldestFirst[to]!;
      const wait = later.time - earlier.time;
      if (wait > seconds) break;
      const below = earlier.depth === null || later.depth === null ? 0 : later.depth - earlier.depth;
      const cost = Math.max(wait / seconds, Math.hypot(distanceKm(earlier, later), below) / km);
      if (cost <= 1) edges.push({ from, to, cost });
    }
  });
  return edges;
}
