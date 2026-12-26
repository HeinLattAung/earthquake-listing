/**
 * Binary search. The list must start with items that pass the test, followed by items that fail it.
 * Returns how many pass, in O(log n).
 */
export function countWhile<T>(list: readonly T[], passes: (item: T) => boolean): number {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (passes(list[middle]!)) low = middle + 1;
    else high = middle;
  }
  return low;
}
