/** A priority queue on a binary heap. The item that `compare` puts first comes out first. */
export class PriorityQueue<T> {
  readonly #heap: T[] = [];
  readonly #compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.#compare = compare;
  }

  get size(): number {
    return this.#heap.length;
  }

  push(item: T): void {
    const heap = this.#heap;
    let child = heap.push(item) - 1;
    while (child > 0) {
      const parent = (child - 1) >>> 1;
      if (this.#compare(heap[parent]!, heap[child]!) <= 0) break;
      this.#swap(parent, child);
      child = parent;
    }
  }

  pop(): T | undefined {
    const heap = this.#heap;
    if (heap.length < 2) return heap.pop();
    const first = heap[0]!;
    heap[0] = heap.pop()!;
    let parent = 0;
    while (true) {
      const left = 2 * parent + 1;
      const right = left + 1;
      let next = parent;
      if (left < heap.length && this.#compare(heap[left]!, heap[next]!) < 0) next = left;
      if (right < heap.length && this.#compare(heap[right]!, heap[next]!) < 0) next = right;
      if (next === parent) return first;
      this.#swap(parent, next);
      parent = next;
    }
  }

  #swap(a: number, b: number): void {
    [this.#heap[a], this.#heap[b]] = [this.#heap[b]!, this.#heap[a]!];
  }
}

/** The best `count` items, best first, in O(n log count). It never sorts the whole list. */
export function best<T>(list: Iterable<T>, count: number, compare: (a: T, b: T) => number): T[] {
  const worstFirst = new PriorityQueue<T>((a, b) => compare(b, a));
  for (const item of list) {
    worstFirst.push(item);
    if (worstFirst.size > count) worstFirst.pop();
  }
  const result: T[] = [];
  while (worstFirst.size > 0) result.push(worstFirst.pop()!);
  return result.reverse();
}
