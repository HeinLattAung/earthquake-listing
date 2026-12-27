import { readdir } from "node:fs/promises";
import { expect, it } from "vitest";
import { distanceKm, turn } from "../core/geo.ts";
import { wordsFor } from "../words/words.ts";
import { inPeriod, periodStart } from "../core/period.ts";
import { layoutAxis } from "../features/plots/axis-layout.ts";
import { listOf } from "./lists.ts";
import { loadRegion } from "./load-region.ts";
import { allSites, siteOf } from "./sites.ts";
import countries from "./world/index.json" with { type: "json" };

const world = countries.map(({ id }) => id).filter((id) => id !== "myanmar" && id !== "th");

it("has the three files of every country, and no others", async () => {
  const names = async (folder: string) =>
    (await readdir(new URL(`./world/${folder}/`, import.meta.url))).map((name) => name.replace(".json", ""));
  expect((await names("countries")).sort()).toEqual([...world].sort());
  expect((await names("history")).sort()).toEqual([...world].sort());
  expect(await names("borders")).toEqual(expect.arrayContaining(world));
});

it("gives every country one address, none of which a page has", () => {
  const sites = allSites().map(({ site }) => site);
  expect(new Set(sites).size).toBe(sites.length);
  for (const page of ["history", "near", "countries", "design", "notifications", "earthquake", "newest"])
    expect(sites).not.toContain(page);
});

it("falls back to Myanmar", async () => {
  expect((await siteOf({ site: "nowhere" })).region.id).toBe("myanmar");
  expect((await siteOf({ site: "my" })).lang).toBe("my");
  expect((await siteOf({ site: "malaysia" })).region.facts!.name).toBe("Malaysia");
});

it.each(world)("%s can be shown", async (id) => {
  const region = await loadRegion(id);
  const { saved, savedAt } = await listOf(region);
  const t = wordsFor("en", region);
  const { map, box, cities, towns, facts } = region;

  expect(region.id).toBe(id);
  expect(() => new Intl.DateTimeFormat("en", { timeZone: region.timeZone })).not.toThrow();
  expect(towns.length).toBeGreaterThan(0);
  expect(towns.map(({ name }) => name)).toContain(facts!.town);
  expect(new Set(towns.map(({ name }) => name)).size).toBe(towns.length);
  for (const name of map.cities) expect(cities.map((city) => city.name)).toContain(name);
  for (const { longitude } of [...towns, ...saved]) expect(turn(longitude, box.minlongitude)).toBe(longitude);
  expect(t.site.name).toContain(facts!.name);

  // What the page says about weak ones is true.
  const weakest = (from: number, until: number) =>
    Math.min(...saved.filter(({ time }) => time >= from && time < until).map(({ magnitude }) => magnitude));
  const { least = 0, lately } = region;
  expect(weakest(-Infinity, lately?.from ?? Infinity)).toBeGreaterThanOrEqual(least);
  if (lately) expect(weakest(lately.from, Infinity)).toBeGreaterThanOrEqual(lately.least);

  for (const size of [
    { width: 358, height: 460 },
    { width: 358, height: 600 },
    { width: 1296, height: 760 },
  ]) {
    for (const period of ["1y", "all"] as const) {
      const quakes = inPeriod(saved, period, savedAt);
      const plot = layoutAxis({ size, quakes, period, now: savedAt, city: towns[0]!, region, t });
      expect(plot.dots).toHaveLength(quakes.length * 2);
      const outside = plot.dots.filter(({ x, y }) => !(x >= -1 && x <= size.width + 1 && y >= 0 && y <= size.height));
      expect(outside).toEqual([]);
      expect(plot.ticks.length).toBeGreaterThan(1);
    }
  }
  expect(periodStart("10y", savedAt)).toBeLessThan(savedAt);
});

it("puts both sides of the date line on one map", async () => {
  const fiji = await loadRegion("fj");
  const { saved } = await listOf(fiji);
  expect(saved.some(({ longitude }) => longitude < 180)).toBe(true);
  expect(saved.some(({ longitude }) => longitude > 180)).toBe(true);
  const [suva] = fiji.cities.filter(({ name }) => name === "Suva");
  for (const quake of saved) expect(distanceKm(suva!, quake)).toBeLessThan(1500);
});
