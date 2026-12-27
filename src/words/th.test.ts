import { describe, expect, it } from "vitest";
import { DAY, type Earthquake } from "../core/earthquake.ts";
import { readFilters } from "../core/filters.ts";
import { findTowns } from "../core/find-towns.ts";
import { PERIODS } from "../core/period.ts";
import { DIRECTION_NAMES } from "../core/place.ts";
import { howUsual, type Group } from "../core/surroundings.ts";
import { yearTicks } from "../features/plots/axis-layout.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";
import { THAILAND_LIST } from "../regions/thailand/list.ts";
import { THAILAND } from "../regions/thailand/region.ts";
import { en } from "./en.ts";
import { alternatesOf, pathIn } from "./langs.ts";
import { phrasesOf } from "./phrases.ts";
import { th as makeThai } from "./th.ts";

const { saved } = THAILAND_LIST;
const th = makeThai(THAILAND);
const quake: Earthquake = {
  id: "a",
  magnitude: 4.6,
  time: Date.UTC(2026, 11, 19, 4, 0) / 1000,
  longitude: 99.7,
  latitude: 19.6,
  depth: 10,
  place: "16 km south of Mae Lao",
  felt: 3,
  zone: "inside",
  nearBorder: false,
};
const now = 30_000 * DAY;
const chiangRai = THAILAND.cities.find(({ name }) => name === "Chiang Rai")!;
const at = (id: string, days: number, magnitude: number) => ({
  ...quake,
  id,
  magnitude,
  time: quake.time + days * DAY,
});
const group: Group = {
  main: at("main", 0, 7),
  before: [at("early", -3, 4.2)],
  after: [at("late", 0.5, 5.1), at("b", 0.1, 4)],
};
const filters = (query: string) => readFilters(new URLSearchParams(query), THAILAND.towns, 2026);
/** A number and its unit stay on one line. */
const spaces = (text: string) => text.replaceAll("\u00a0", " ");
/** Names that Thais write in Latin letters too. */
const latinIn = (text: string) =>
  /undefined|null|[A-Za-z]/.test(
    text.replace(
      /USGS|TMD|GeoNames|Natural Earth|Unicode|Japan|%s|Google( Play)?|Apple|Mozilla|Microsoft|Chrome|Edge|Firefox|Safari|iPhone|iOS/g,
      "",
    ),
  );

it("writes times in the Thai calendar", () => {
  expect(spaces(th.formatTime(quake.time))).toBe("19 ธันวาคม 2569 เวลา 11:00 น.");
  expect(spaces(th.formatDay(quake.time))).toBe("19 ธ.ค. 2569");
  expect(spaces(th.timeAgo(now - 7200, now))).toBe("เมื่อ 2 ชั่วโมงที่แล้ว");
  expect(th.timeAgo(now - 5, now)).toBe("เมื่อสักครู่");
  expect([th.year(1900), th.plain(100)]).toEqual(["2443", "100"]);
});

it("puts round Thai years on a timeline, at their right place", () => {
  const range = { start: Date.UTC(1900, 0) / 1000, end: Date.UTC(2026, 11, 27) / 1000 };
  const ticks = yearTicks(range, 600, th);
  expect(ticks.length).toBeGreaterThan(3);
  for (const { time, text } of ticks) {
    expect(Number(text) % 10).toBe(0);
    expect(new Date(time * 1000).getUTCFullYear()).toBe(Number(text) - 543);
  }
  for (const { text } of yearTicks(range, 600, en(THAILAND))) expect(Number(text) % 10).toBe(0);
});

it("names an earthquake", () => {
  expect(spaces(th.describeQuake(quake))).toBe("แผ่นดินไหวขนาด 4.6 ทางใต้ของแม่ลาว 16 กม.");
  expect(spaces(th.describeQuake({ ...quake, place: "Near Chiang Mai" }))).toBe("แผ่นดินไหวขนาด 4.6 ใกล้เชียงใหม่");
  expect(spaces(th.place("5 km north of Tachilek, Myanmar"))).toBe("ทางเหนือของท่าขี้เหล็ก (เมียนมา) 5 กม.");
  // Nobody has given it a Thai name yet.
  expect(th.town("Nyaunglebin, Myanmar")).toBe("Nyaunglebin (เมียนมา)");
});

it("has a word of its own for each direction", () => {
  const words = DIRECTION_NAMES.map((name) => th.place(`5 km ${name} of Pai`));
  expect(new Set(words).size).toBe(16);
  expect(words.filter(latinIn)).toEqual([]);
});

describe("towns", () => {
  it("all have a Thai name", () =>
    expect(THAILAND.towns.map(({ name }) => th.town(name)).filter((name) => /[^\u0e00-\u0e7f .-]/.test(name))).toEqual(
      [],
    ));
  it("are found by their Thai and their English name", () => {
    const find = (text: string) => findTowns(THAILAND.towns, text, 6, th.town).map(({ name }) => name);
    expect(find("เชียงใหม่")[0]).toBe("Chiang Mai");
    expect(find("chiang mai")[0]).toBe("Chiang Mai");
    expect(find("กรุงเทพ")[0]).toBe("Bangkok");
  });
  it("with the same name are the same place", () => {
    const places = new Map<string, { latitude: number; longitude: number }>();
    for (const town of THAILAND.towns) {
      const same = places.get(th.town(town.name));
      if (same) expect(Math.hypot(same.latitude - town.latitude, same.longitude - town.longitude)).toBeLessThan(0.15);
      places.set(th.town(town.name), town);
    }
  });
});

it("leaves no English behind in what it says about earthquakes", () => {
  const known = saved.filter(({ place }) => !latinIn(th.place(place)));
  // Nearly every place of the list has a Thai name.
  expect(known.length / saved.length).toBeGreaterThan(0.99);
  const everything = known
    .filter((_, i) => i % 5 === 0)
    .flatMap((quake) => [
      th.describeDetails(quake, chiangRai),
      th.describeNote(quake, chiangRai),
      th.describeDepth(quake),
      th.describeHowUsual(howUsual(quake, saved)),
      th.now.latest(quake.time, now),
      th.now.strong(quake, saved.slice(0, 3), now),
      th.near.what(quake, now),
    ]);
  for (const period of PERIODS)
    everything.push(
      th.near.nearest(quake, th.page.km(12), period),
      th.near.alsoNearest(period),
      th.near.onlyOne(period),
      th.near.none("ปาย", 100, period),
      th.near.count(12, 100, period),
      th.now.count(12, period),
      th.now.strongestList(period),
    );
  everything.push(th.describeWhatFollowed(group), th.describeLink(group.after[0]!, group).before);
  for (const query of ["", "near=Pai&from=1950&to=1980&depth=deep&magnitude=6", "from=2025&to=2025"])
    everything.push(th.describeResult(12, filters(query), 2026), th.describeResult(0, filters(query), 2026));
  expect(everything.filter(latinIn)).toEqual([]);
  // A year of the other calendar would be wrong by 543 years.
  expect(everything.filter((text) => /(?<!\d)(19|20)\d\d(?!\d)/.test(text))).toEqual([]);
});

it("has no fixed text left in English, and no Western year", () => {
  const texts = (value: unknown): string[] =>
    typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
  const all = texts({ ...th, lang: "", region: "" });
  expect(all.length).toBeGreaterThan(150);
  expect(all.filter(latinIn)).toEqual([]);
  expect(all.filter((text) => /(?<!\d)(19|20)\d\d(?!\d)/.test(text))).toEqual([]);
});

it("is only for Thailand, and has its own address", () => {
  expect(() => makeThai(MYANMAR)).toThrow();
  expect([pathIn(th, "/"), pathIn(th, "/history")]).toEqual(["/thai", "/thai/history"]);
  expect(alternatesOf({ lang: "th", region: THAILAND }, "/near")).toEqual({
    canonical: "/thai/near",
    languages: { en: "/th/near", th: "/thai/near" },
  });
});

describe("lines", () => {
  const pieces = (text: string) => phrasesOf(spaces(text))!.map(({ text }) => text);
  it("break between a direction and a town, never inside a name", () => {
    expect(pieces(th.place("28 km southwest of Si Sawat"))).toEqual(["ทางตะวันตกเฉียงใต้", "ของศรีสวัสดิ์", "28", "กม."]);
    expect(pieces(th.place("5 km south-southwest of Chiang Khong"))).toEqual([
      "ทางใต้",
      "ค่อนไปทางตะวันตก",
      "ของเชียงของ",
      "5",
      "กม.",
    ]);
    expect(pieces("แผ่นดินไหวล่าสุดใกล้แม่ลาว")).toEqual(["แผ่นดินไหวล่าสุด", "ใกล้แม่ลาว"]);
  });
  it("keep the word for earthquake whole", () =>
    expect(pieces(th.describeQuake(quake)).slice(0, 2)).toEqual(["แผ่นดินไหว", "ขนาด"]));
  it("can break inside a long sentence", () => {
    expect(phrasesOf(th.missing.quakeText)!.some(({ isLong }) => isLong)).toBe(true);
    for (const { name } of THAILAND.towns)
      expect(phrasesOf(`ใกล้${th.town(name)}`)!.filter(({ isLong }) => isLong)).toEqual([]);
  });
});
