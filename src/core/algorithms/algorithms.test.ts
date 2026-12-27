import { describe, expect, it } from "vitest";
import { countWhile } from "./binary-search.ts";
import { breadthFirst } from "./breadth-first.ts";
import { type Edge, minimumSpanningForest } from "./kruskal.ts";
import { mergeSorted } from "./merge.ts";
import { best, PriorityQueue } from "./priority-queue.ts";
import { median, quickSelect } from "./quick-select.ts";
import { simplify } from "./simplify.ts";
import { UnionFind } from "./union-find.ts";

/** The same "random" lists on every run: many sizes, with many equal values. */
function randomLists(): number[][] {
  let seed = 7;
  const next = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
  return Array.from({ length: 60 }, (_, size) => Array.from({ length: size }, () => Math.floor(next() * 25)));
}
const ascending = (a: number, b: number) => a - b;

describe("each algorithm agrees with a simple, slow version", () => {
  it.each(randomLists().map((list) => [list.length, list] as const))("with %i values", (size, list) => {
    const sorted = list.toSorted(ascending);

    for (const limit of [-1, 0, 12, 25]) {
      expect(countWhile(sorted, (value) => value < limit)).toBe(list.filter((value) => value < limit).length);
    }

    const queue = new PriorityQueue(ascending);
    for (const value of list) queue.push(value);
    expect(Array.from(list, () => queue.pop())).toEqual(sorted);
    expect(queue.pop()).toBeUndefined();

    for (const count of [0, 1, 5, size + 1]) expect(best(list, count, ascending)).toEqual(sorted.slice(0, count));
    for (let i = 0; i < size; i++) expect(quickSelect(list, i)).toBe(sorted[i]);

    const half = size >> 1;
    expect(mergeSorted(list.slice(0, half).sort(ascending), list.slice(half).sort(ascending), ascending)).toEqual(
      sorted,
    );
  });
});

describe("quick select", () => {
  it("does not change the list it is given", () => {
    const list = [3, 1, 2];
    quickSelect(list, 1);
    expect(list).toEqual([3, 1, 2]);
  });
  it("refuses an index outside the list", () => expect(() => quickSelect([1], 1)).toThrow(RangeError));
  it("finds the median of odd, even and empty lists", () => {
    expect(median([9, 1, 5])).toBe(5);
    expect(median([1, 2, 3, 10])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("merge", () => {
  it("puts the first list first on a tie", () => {
    expect(mergeSorted([{ n: 1, from: "a" }], [{ n: 1, from: "b" }], (a, b) => a.n - b.n)[0]!.from).toBe("a");
  });
});

describe("union-find", () => {
  it("joins groups once", () => {
    const groups = new UnionFind(5);
    expect(groups.join(0, 1)).toBe(true);
    expect(groups.join(3, 4)).toBe(true);
    expect(groups.join(1, 0)).toBe(false);
    expect(groups.find(0)).toBe(groups.find(1));
    expect(groups.find(0)).not.toBe(groups.find(3));
    groups.join(1, 4);
    expect(groups.find(0)).toBe(groups.find(3));
    expect(groups.find(2)).toBe(2);
  });
});

describe("Kruskal", () => {
  const edges: Edge[] = [
    { from: 0, to: 1, cost: 4 },
    { from: 1, to: 2, cost: 1 },
    { from: 0, to: 2, cost: 2 },
    { from: 3, to: 4, cost: 9 },
  ];
  it("keeps the cheapest edges, without loops, in each separate part", () => {
    expect(minimumSpanningForest(6, edges).map((edge) => edge.cost)).toEqual([1, 2, 9]);
  });
});

describe("breadth-first search", () => {
  it("visits the nearest first, ends on loops and leaves out what it cannot reach", () => {
    const graph = [[1, 2], [3, 0], [3], [0], [0]];
    expect([...breadthFirst(0, (node) => graph[node]!)]).toEqual([
      [0, 0],
      [1, 1],
      [2, 1],
      [3, 2],
    ]);
  });
});

describe("simplify", () => {
  const circle = Array.from(
    { length: 361 },
    (_, i) => [Math.cos((i * Math.PI) / 180), Math.sin((i * Math.PI) / 180)] as const,
  );

  it("leaves out points on a straight line", () => {
    expect(
      simplify(
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 5],
        ],
        0.1,
      ),
    ).toEqual([
      [0, 0],
      [2, 0],
      [2, 5],
    ]);
  });
  it("keeps a closed outline closed and within the tolerance", () => {
    const rough = simplify(circle, 0.05);
    expect(rough.length).toBeLessThan(20);
    expect(rough[0]).toEqual(circle[0]);
    expect(rough.at(-1)).toEqual(circle.at(-1));
    // The middle of each straight piece is where it is furthest from the circle.
    for (let i = 1; i < rough.length; i++) {
      const [a, b] = [rough[i - 1]!, rough[i]!];
      expect(1 - Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)).toBeLessThanOrEqual(0.051);
    }
  });
});
