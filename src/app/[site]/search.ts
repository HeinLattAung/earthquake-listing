export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** What stands behind the "?". Only the first of each name counts, as in the browser. */
export async function readSearch(searchParams: SearchParams): Promise<URLSearchParams> {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) params.set(name, [value].flat()[0] ?? "");
  return params;
}
