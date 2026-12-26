/** Breadth-first search: every node that can be reached, nearest first, with its number of steps. */
export function breadthFirst(start: number, neighbours: (node: number) => readonly number[]): Map<number, number> {
  const steps = new Map([[start, 0]]);
  // A Map keeps insertion order and visits what is added while looping, so it is also the queue.
  for (const [node, step] of steps) {
    for (const next of neighbours(node)) if (!steps.has(next)) steps.set(next, step + 1);
  }
  return steps;
}
