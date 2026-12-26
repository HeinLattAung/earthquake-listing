/** The value that would be at `index` if the list were sorted, in O(n) on average. */
export function quickSelect(values: readonly number[], index: number): number {
  if (!Number.isInteger(index) || index < 0 || index >= values.length) throw new RangeError(`No value at ${index}`);
  const list = [...values];
  let low = 0;
  let high = list.length - 1;
  while (true) {
    const pivot = middleOf(list[low]!, list[(low + high) >>> 1]!, list[high]!);
    // Three parts: smaller, equal, larger. Many equal values, such as a depth of 10 km, stay fast.
    let smaller = low;
    let larger = high;
    let i = low;
    while (i <= larger) {
      const value = list[i]!;
      if (value < pivot) {
        list[i++] = list[smaller]!;
        list[smaller++] = value;
      } else if (value > pivot) {
        list[i] = list[larger]!;
        list[larger--] = value;
      } else i++;
    }
    if (index < smaller) high = smaller - 1;
    else if (index > larger) low = larger + 1;
    else return pivot;
  }
}

/** The middle value, or null for an empty list. With an even count, the mean of the two in the middle. */
export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const half = values.length >>> 1;
  const upper = quickSelect(values, half);
  return values.length % 2 === 1 ? upper : (quickSelect(values, half - 1) + upper) / 2;
}

function middleOf(a: number, b: number, c: number): number {
  return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
}
