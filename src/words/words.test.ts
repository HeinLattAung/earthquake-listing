import { describe, expect, it } from "vitest";
import { DAY, type Earthquake } from "../core/earthquake.ts";
import { readFilters } from "../core/filters.ts";
import { findTowns } from "../core/find-towns.ts";
import { PERIODS } from "../core/period.ts";
import { DIRECTION_NAMES } from "../core/place.ts";
import { howUsual, type Group } from "../core/surroundings.ts";
import { wordsFor } from "./words.ts";
import { alternatesOf, pathIn } from "./langs.ts";
import { MYANMAR_LIST } from "../regions/myanmar/list.ts";
import { MYANMAR } from "../regions/myanmar/region.ts";

const { saved } = MYANMAR_LIST;
const en = wordsFor("en", MYANMAR);
const my = wordsFor("my", MYANMAR);

const quake: Earthquake = {
  id: "a",
  magnitude: 4.6,
  time: Date.UTC(2026, 11, 19, 4, 0) / 1000,
  longitude: 95.6,
  latitude: 16.9,
  depth: 10,
  place: "16 km south of Nyaungdon",
  felt: 3,
  zone: "inside",
  nearBorder: false,
};
const now = 10_000 * DAY;
const yangon = MYANMAR.cities.find(({ name }) => name === "Yangon")!;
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
const filters = (query: string) => readFilters(new URLSearchParams(query), MYANMAR.towns, 2026);

describe("English", () => {
  it("writes the time in Myanmar", () =>
    expect(en.formatTime(Date.UTC(2025, 2, 28, 6, 20, 53) / 1000)).toBe("28 March 2025 at 12:50"));
  it.each([
    [30, "less than a minute ago"],
    [60, "1 minute ago"],
    [7200, "2 hours ago"],
    [400 * DAY, "13 months ago"],
    [800 * DAY, "2 years ago"],
  ])("%i seconds is %s", (seconds, text) => expect(en.timeAgo(now - seconds, now)).toBe(text));
  it("names an earthquake", () => {
    expect(en.describeQuake(quake)).toBe("Magnitude 4.6, 16 km south of Nyaungdon");
    expect(en.describeQuake({ ...quake, place: "Near Mandalay", magnitude: 7 })).toBe("Magnitude 7.0 near Mandalay");
  });
  it("gives the details", () => {
    expect(en.describeDetails(quake, null)).toBe(
      "19 December 2026 at 10:30, 10 km deep. 3 people told USGS they felt it.",
    );
    expect(en.describeDetails({ ...quake, felt: 1, zone: "offshore", depth: null }, null)).toBe(
      "19 December 2026 at 10:30, depth not known, offshore. 1 person told USGS they felt it.",
    );
  });
  it.each([
    ["", 3179, "3,179 earthquakes since 1900"],
    ["near=Mandalay&magnitude=5", 1, "1 earthquake of magnitude 5 or more within 100 km of Mandalay since 1900"],
    ["from=1950&to=1980&depth=deep", 2, "2 earthquakes more than 70 km deep from 1950 to 1980"],
    ["from=2025&to=2025", 0, "No earthquakes in 2025"],
  ])("describes the filters %s", (query, count, text) =>
    expect(en.describeResult(count, filters(query), 2026)).toBe(text),
  );
  it("says what came before and after", () => {
    expect(en.describeWhatFollowed(group)).toBe(
      "At least 2 earthquakes followed nearby, the strongest 5.1. One weaker earthquake came 3 days before it.",
    );
    expect(en.describeLink(group.after[0]!, group).before).toBe("It came 12 hours after a stronger one: ");
  });
});

describe("both languages", () => {
  it.each([en, my])("only doubt the depths USGS assumes, $lang", ({ describeDepth }) => {
    expect(describeDepth({ ...saved[0]!, depth: 10 })).toMatch(/USGS/);
    expect(describeDepth({ ...saved[0]!, depth: 107 })).not.toMatch(/USGS/);
  });
  it.each([en, my])("do not say nobody felt it before people could report it, $lang", ({ describeReports }) => {
    expect(describeReports({ ...quake, felt: 0 })).not.toBe("");
    expect(describeReports({ ...quake, felt: 0, time: -1_000_000 })).toBe("");
  });
});

/** A number and its unit stay on one line. */
const spaces = (text: string) => text.replaceAll("\u00a0", " ");

describe("Burmese", () => {
  it("writes numbers, dates and spans", () => {
    expect(my.number(3179)).toBe("၃,၁၇၉");
    expect(spaces(my.formatTime(quake.time))).toBe("၂၀၂၆ ခုနှစ် ဒီဇင်ဘာ ၁၉ ရက် ၁၀:၃၀ နာရီ");
    expect(my.formatDay(quake.time)).toBe("၁၉-၁၂-၂၀၂၆");
    expect(spaces(my.timeAgo(now - 7200, now))).toBe("လွန်ခဲ့သော ၂ နာရီက");
    expect(spaces(my.timeAgo(now - 5, now))).toBe("ယခုလေးတင်");
  });
  it("names an earthquake", () => {
    expect(spaces(my.describeQuake(quake))).toBe("ပြင်းအား ၄.၆၊ ညောင်တုန်း တောင်ဘက် ၁၆ ကီလိုမီတာ");
    expect(spaces(my.describeQuake({ ...quake, place: "Near Mandalay" }))).toBe("ပြင်းအား ၄.၆၊ မန္တလေးအနီး");
  });
  it("has a word for each direction", () => {
    for (const name of DIRECTION_NAMES) expect(my.place(`5 km ${name} of Bago`)).not.toMatch(/[a-z]/i);
  });
  it("finds a town by its Burmese and its English name", () => {
    const find = (text: string) => findTowns(MYANMAR.towns, text, 6, my.town).map(({ name }) => name);
    expect(find("မန္တ")).toEqual(["Mandalay"]);
    expect(find("manda")).toEqual(["Mandalay"]);
    // Two letters that only differ in their marks.
    expect(find("ပဲခူး")).toEqual(["Bago"]);
  });

  /** What a page says for one earthquake. Latin letters are only allowed in USGS and in names. */
  const sentences = (quake: Earthquake) => [
    my.describeDetails(quake, yangon),
    my.describeNote(quake, yangon),
    my.describeDepth(quake),
    my.formatDay(quake.time),
    my.describeHowUsual(howUsual(quake, saved)),
    my.now.latest(quake.time, now),
    my.now.strong(quake, saved.slice(0, 3), now),
  ];
  it("leaves no English digits or words behind", () => {
    const everything = saved.filter((_, i) => i % 40 === 0).flatMap(sentences);
    for (const period of PERIODS)
      everything.push(
        my.near.nearest(quake, my.page.km(12), period),
        my.near.alsoNearest(period),
        my.near.onlyOne(period),
        my.near.none("", 100, period),
        my.near.count(12, 100, period),
      );
    everything.push(
      my.near.latest("", my.page.km(12)),
      my.near.what(quake, now),
      my.near.wider(200),
      my.near.rough(30),
    );
    everything.push(my.describeWhatFollowed(group), my.describeLink(group.after[0]!, group).before);
    for (const query of ["", "near=Pyay&from=1950&to=1980&depth=deep&magnitude=6", "from=2025&to=2025"])
      everything.push(my.describeResult(12, filters(query), 2026), my.describeResult(0, filters(query), 2026));
    expect(everything.filter((text) => /[0-9]|undefined|[A-Za-z]/.test(text.replace(/USGS|%s/g, "")))).toEqual([]);
  });
  it("has no fixed text left in English", () => {
    const texts = (value: unknown): string[] =>
      typeof value === "string"
        ? [value]
        : value && typeof value === "object"
          ? Object.values(value).flatMap(texts)
          : [];
    const { site, common, now, plots, page, near, history, missing } = my;
    const all = texts({ site, common, now, plots, page, near, history, missing });
    expect(all.length).toBeGreaterThan(90);
    expect(all.filter((text) => /[0-9]|[A-Za-z]/.test(text.replace(/USGS|%s/g, "")))).toEqual([]);
  });
  // Kanbe waits for somebody who knows how it is written. See docs/burmese.md.
  it("knows the towns inside Myanmar", () => {
    const names = new Set([
      ...MYANMAR.towns.map(({ name }) => name),
      ...saved.map(({ place }) => place.replace(/^(Near|\d+ km \S+ of) /, "")),
    ]);
    expect([...names].filter((name) => !name.includes(",") && /[a-z]/i.test(my.town(name))).sort()).toEqual(["Kanbe"]);
  });
});

it("keeps the page when the language changes", () => {
  expect([pathIn(en, "/"), pathIn(my, "/"), pathIn(my, "/history")]).toEqual(["/", "/my", "/my/history"]);
  expect(alternatesOf({ lang: "my", region: MYANMAR }, "/history")).toEqual({
    canonical: "/my/history",
    languages: { en: "/history", my: "/my/history" },
  });
});
