import { afterEach, beforeEach, expect, it, vi } from "vitest";

const feature = (id: string, time: number) => ({
  id,
  properties: { mag: 5, time, place: "16 km S of Nyaungdon, Burma (Myanmar)", felt: 0 },
  geometry: { coordinates: [95.6, 16.9, 10] },
});
const answer = (id: string) => Response.json({ features: [feature(id, Date.now() - 60_000)] });
const usgs = vi.fn<() => Promise<Response>>();

beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2027, 0, 5) });
  vi.stubGlobal("fetch", usgs);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.resetModules();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const open = async () => (await import("./load-earthquakes.ts")).loadEarthquakes;
const later = (ms: number, response: () => Response) =>
  new Promise<Response>((resolve) => setTimeout(() => resolve(response()), ms));

it("does not let a visitor wait for a slow USGS, and has its answer for the next one", async () => {
  usgs.mockImplementation(() => later(7000, () => answer("late")));
  const load = await open();
  const first = load();
  await vi.advanceTimersByTimeAsync(4000);
  expect(await first).toMatchObject({ isLive: false });
  await vi.advanceTimersByTimeAsync(3000);
  const second = await load();
  expect(second.isLive).toBe(true);
  expect(second.catalogue[0]!.id).toBe("late");
  expect(usgs).toHaveBeenCalledTimes(1);
});

it("keeps the newest list when USGS stops answering", async () => {
  usgs.mockImplementation(async () => answer("fresh"));
  const load = await open();
  const { asOf } = await load();
  usgs.mockImplementation(async () => new Response("", { status: 503 }));
  await vi.advanceTimersByTimeAsync(61_000);
  const after = await load();
  expect(after).toMatchObject({ isLive: false, asOf });
  expect(after.catalogue[0]!.id).toBe("fresh");
});
