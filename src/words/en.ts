import { type Catalogue, strongest } from "../core/catalogue.ts";
import type { City } from "../core/cities.ts";
import type { DepthKind } from "../core/depth.ts";
import type { Earthquake } from "../core/earthquake.ts";
import { type Filters, FIRST_YEAR, NEAR_KM } from "../core/filters.ts";
import { distanceKm } from "../core/geo.ts";
import type { Period } from "../core/period.ts";
import { couldReport } from "../core/reports.ts";
import { type Group, isAssumedDepth, NEARBY_KM, type Usual } from "../core/surroundings.ts";
import { momentOf, spanOf } from "../core/time.ts";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const number = (value: number) => value.toLocaleString("en");
const magnitude = (value: number) => value.toFixed(1);
const count = (value: number, one: string, many = `${one}s`) => `${number(value)} ${value === 1 ? one : many}`;
const earthquakes = (value: number) => count(value, "earthquake");

const shortMonth = (month: number) => MONTHS[month]!.slice(0, 3);

function formatTime(time: number): string {
  const { year, month, day, clock } = momentOf(time);
  return `${day} ${MONTHS[month]} ${year} at ${clock}`;
}

function formatSpan(seconds: number): string {
  const { count: n, unit } = spanOf(seconds);
  return n === 0 ? "less than a minute" : count(n, unit);
}
const timeAgo = (time: number, now: number) => `${formatSpan(now - time)} ago`;

const depthOf = (depth: number | null) => (depth === null ? "depth not known" : `${depth} km deep`);

/** "Magnitude 7.7 near Mandalay" or "Magnitude 4.6, 16 km south of Nyaungdon". */
const describeQuake = (quake: Earthquake) => {
  const isNear = quake.place.startsWith("Near ");
  return `Magnitude ${magnitude(quake.magnitude)}${isNear ? ` near ${quake.place.slice(5)}` : `, ${quake.place}`}`;
};

const describeDistance = (quake: Earthquake, city: City) =>
  `${number(Math.round(distanceKm(city, quake)))} km from ${city.name}`;

/** What is only true for some earthquakes. */
const describePosition = ({ zone, nearBorder }: Earthquake): string | null =>
  zone === "offshore" ? "Offshore" : nearBorder ? "Near the border" : null;

/** Under a place in a list: "54 km from Yangon, offshore". */
function describeNote(quake: Earthquake, city: City | null | undefined): string {
  const position = describePosition(quake);
  if (!city) return position ?? "";
  return [describeDistance(quake, city), position?.toLowerCase()].filter(Boolean).join(", ");
}

function describeReports(quake: Earthquake): string {
  if (quake.felt > 0) return `${count(quake.felt, "person", "people")} told USGS they felt it.`;
  return couldReport(quake) ? "Nobody has told USGS they felt it." : "";
}

/** "19 December 2026 at 10:30, 10 km deep, 54 km from Yangon. 3 people told USGS they felt it." */
function describeDetails(quake: Earthquake, city: City | null): string {
  const facts = [
    formatTime(quake.time),
    depthOf(quake.depth),
    describePosition(quake)?.toLowerCase(),
    city && describeDistance(quake, city),
  ].filter(Boolean);
  return `${facts.join(", ")}. ${describeReports(quake)}`.trim();
}

const DEPTH_WORDS: Record<DepthKind, string> = {
  shallow: "less than 30 km deep",
  middle: "30 to 70 km deep",
  deep: "more than 70 km deep",
};

/** "41 earthquakes of magnitude 5 or more within 100 km of Mandalay since 1900" */
function describeResult(found: number, { from, to, magnitude, depth, near }: Filters, thisYear: number): string {
  const years = from === to ? `in ${from}` : to === thisYear ? `since ${from}` : `from ${from} to ${to}`;
  return [
    found === 0 ? "No earthquakes" : earthquakes(found),
    magnitude && `of magnitude ${magnitude} or more`,
    depth && DEPTH_WORDS[depth],
    near && `within ${NEAR_KM} km of ${near.name}`,
    years,
  ]
    .filter(Boolean)
    .join(" ");
}

function describeHowUsual({ others, asStrong, typicalMagnitude }: Usual): string {
  const where = `within ${NEARBY_KM} km since ${FIRST_YEAR}`;
  if (others === 0) return `No other earthquake is listed ${where}.`;
  const listed = `${count(others, "other is", "others are")} listed ${where}.`;
  if (asStrong === 0) return `${listed} This is the strongest.`;
  return `${listed} ${count(asStrong, "was", "were")} at least this strong. The typical magnitude was ${magnitude(typicalMagnitude!)}.`;
}

/** For the main earthquake of a group. The grouping misses some, so the count is a minimum. */
function describeWhatFollowed({ main, before, after }: Group): string {
  const first = before.at(-1);
  const span = first && formatSpan(main.time - first.time);
  const later =
    after.length > 0 &&
    `At least ${earthquakes(after.length)} followed nearby, the strongest ${magnitude(strongest(after, 1)[0]!.magnitude)}.`;
  const earlier =
    first &&
    (before.length === 1
      ? `One weaker earthquake came ${span} before it.`
      : `${before.length} weaker earthquakes came in the ${span} before it.`);
  return [later, earlier].filter(Boolean).join(" ");
}

function describeDepth(depth: number | null): string {
  if (depth === null) return "USGS does not know how deep it was.";
  const effect =
    depth < 30
      ? "Shallow earthquakes shake the ground right above them the most."
      : depth <= 70
        ? "At this depth the shaking right above it is weaker than from a shallow earthquake of the same size."
        : "Deep earthquakes are often felt far away, but less strongly right above them.";
  return isAssumedDepth(depth) ? `${effect} USGS often writes ${depth} km when it cannot measure the depth.` : effect;
}

const PERIOD_WORDS: Record<Period, string> = {
  "1y": "in the last year",
  "10y": "in the last 10 years",
  all: "since 1900",
};

/** Every word of the site. my.ts has the same shape, so TypeScript finds what is missing there. */
export const en = {
  lang: "en" as "en" | "my",
  /** For numbers next to a picture, such as years on a timeline. */
  plain: (value: number) => String(value),
  number,
  magnitude,
  shortMonth,
  formatTime,
  /** Short, for lists: "19 Dec 2026". */
  formatDay(time: number) {
    const { year, month, day } = momentOf(time);
    return `${day} ${shortMonth(month)} ${year}`;
  },
  formatSpan,
  timeAgo,
  /** Counted from an earthquake: "5 days". */
  after: (n: number, unit: "hour" | "day") => count(n, unit),
  town: (name: string) => name,
  place: (place: string) => place,
  depthOf,
  describeQuake,
  describeDistance,
  describePosition,
  describeNote,
  describeReports,
  describeDetails,
  describeResult,
  describeHowUsual,
  describeWhatFollowed,
  describeDepth,
  /** "It came 12 hours after a stronger one:" and then a link. */
  describeLink(quake: Earthquake, { main }: Group) {
    const direction = quake.time < main.time ? "before" : "after";
    return {
      before: `It came ${formatSpan(Math.abs(quake.time - main.time))} ${direction} a stronger one: `,
      name: describeQuake(main),
      after: ". They probably belong together.",
    };
  },

  site: {
    name: "Myanmar earthquakes",
    /** For the browser tab. %s is the page. */
    titles: "%s, Myanmar earthquakes",
    description: "The latest earthquakes in and near Myanmar, and every one listed since 1900.",
    /** What this language calls itself, for the switch. */
    language: "English",
    skip: "Skip to content",
    menu: "Main",
    now: "Now",
    history: "History",
    footer:
      "Earthquakes from the US Geological Survey, which lists few below magnitude 4 in Myanmar. You can feel shaking that never appears here. This is not a warning service.",
  },

  common: {
    magnitude: "Magnitude",
    depth: "Depth",
    depths: { shallow: "Under 30 km", middle: "30 to 70 km", deep: "Over 70 km" } satisfies Record<DepthKind, string>,
    yourCity: "Your city",
    choose: "Choose",
    seeHowFar: "See how far away it was",
    open: "Open this earthquake",
    earlier: "Earlier",
    later: "Later",
    tryAgain: "Try again",
    since1900: "Since 1900",
    incomplete: "Older lists are incomplete. More dots do not mean more earthquakes.",
    loading: "Loading earthquakes…",
    listFailed: "The earthquakes could not be loaded",
    historyFailed: "The earthquakes since 1900 could not be loaded",
    checkConnection: "Check your connection, then try again.",
    notLive: "Live data is not available",
    listSavedOn: (time: number) =>
      `USGS cannot be reached. This list was saved on ${formatTime(time)}, so newer earthquakes are missing.`,
    earthquakes: "Earthquakes",
  },

  now: {
    latest: (time: number, now: number) =>
      `The latest earthquake was ${timeAgo(time, now)}, on ${formatTime(time)} Myanmar time.`,
    strong(quake: Earthquake, since: Catalogue, now: number) {
      const ago = timeAgo(quake.time, now);
      const what =
        since.length === 0
          ? "More earthquakes can follow."
          : `${count(since.length, "more earthquake", "more earthquakes")} since, the strongest ${magnitude(strongest(since, 1)[0]!.magnitude)}.`;
      return [
        `${ago[0]!.toUpperCase()}${ago.slice(1)}, on ${formatTime(quake.time)} Myanmar time.`,
        quake.depth !== null && `${depthOf(quake.depth)}.`,
        what,
      ]
        .filter(Boolean)
        .join(" ");
    },
    checked: (time: number, now: number) =>
      `Checked with USGS ${timeAgo(time, now)}. A new earthquake can take a while to appear.`,
    count: (n: number, period: Period) => `${earthquakes(n)} ${PERIOD_WORDS[period]}`,
    mostly: "Mostly magnitude 4 and above. USGS lists few smaller ones here.",
    periodShown: "Period shown",
    periods: { "1y": "1 year", "10y": "10 years", all: "Since 1900" } satisfies Record<Period, string>,
    loadingHistory: "Loading earthquakes since 1900…",
    theLatest: "The latest earthquake",
    strongestThisWeek: "The strongest this week",
    under: "Under the surface",
    underText:
      "The country seen from the east, with north to the right. Many shallow earthquakes follow the Sagaing fault. The deep ones are where the Indian plate sinks below Myanmar.",
    underNote:
      "Depth is stretched so it can be seen, and the depth lines fit the deep earthquakes in the west. When USGS cannot measure a depth it often writes 10 or 35 km, so some earthquakes form flat layers.",
    latestList: "Latest",
    strongestList: (period: Period) => `Strongest ${PERIOD_WORDS[period]}`,
    searchAll: "Search all earthquakes since 1900",
    none: "There are no earthquakes to show",
    noneText: "Try again in a minute.",
  },

  plots: {
    axis: "Map of Myanmar beside a timeline. Both share the north to south axis. The lists below have the same earthquakes.",
    local: "Map of the surroundings beside a timeline. Both share the north to south axis.",
    depth: "Myanmar lying flat, with each earthquake drawn below the surface at its depth.",
    section: "A cut through the ground from west to east, with each earthquake at its depth.",
    mandalay2025: "2025 Mandalay earthquake",
  },

  page: {
    notFound: "Earthquake not found",
    description: (quake: Earthquake) =>
      `${formatTime(quake.time)} Myanmar time${quake.depth === null ? "" : `, ${depthOf(quake.depth)}`}. See where it was, how far from your city, and what followed.`,
    imageAlt: "The earthquake on a map of Myanmar",
    /** The time stays right while the page is open, so it is given apart. */
    when: (time: number, ago: string) => `${formatTime(time)} Myanmar time, ${ago}.`,
    position: {
      offshore: "It was offshore.",
      border: "It was near the border, so it may have been on the other side.",
    },
    savedOn: (time: number) => `USGS cannot be reached. This is what was known on ${formatTime(time)}.`,
    share: "Share",
    copied: "Link copied",
    copyFailed: "Could not copy. Use the address of this page.",
    tellUsgs: "Tell USGS if you felt it",
    moreAtUsgs: "More at USGS",
    whoFelt: "Who felt it",
    noReports: "People could not report to USGS yet.",
    manyDoNot: "Many who feel an earthquake do not report it.",
    howUsual: "How usual it is here",
    beforeAfter: "Before and after",
    alone: "No other listed earthquake seems to belong to it.",
    followed: (n: number, isWholeMonth: boolean) =>
      `At least ${number(n)} followed ${isWholeMonth ? "in 30 days" : "so far"}`,
    hereSince1900: (n: number) => `${earthquakes(n)} here since 1900`,
    rule: "Found with a common rule for place and time. It can miss some, or include one that is not related.",
    within: `Within ${NEARBY_KM} km. Older lists are incomplete, so more dots do not mean more earthquakes.`,
    shown: "Earthquakes shown",
    whatFollowed: "What followed",
    thisOne: "This earthquake",
    below: "Below the ground here",
    belowText:
      "A cut through the ground from west, on the left, to east. It shows the same earthquakes as the map. Depth has the same scale as distance, so this is the true shape.",
    strongestFollowed: "Strongest that followed",
    strongestNearby: `Strongest within ${NEARBY_KM} km since 1900`,
    noOther: "No other earthquake is listed here",
    distances: "Distance from cities",
    isYourCity: "(your city)",
    km: (km: number) => `${number(Math.round(km))} km`,
    allNear: (town: string) => `All earthquakes near ${town}`,
  },

  history: {
    description: "Every earthquake listed in and near Myanmar since 1900. Search by town, year, magnitude and depth.",
    filter: "Filter earthquakes",
    near: "Near",
    anyTown: "Any town",
    noTown: "No town with this name. Try a larger one nearby.",
    suggestions: "Suggestions",
    from: "From",
    to: "To",
    any: "Any",
    orMore: (least: number) => `${least} or more`,
    clear: "Clear filters",
    failedText: "The filters work again when they are loaded. Check your connection.",
    nothing: "Nothing in the list fits these filters",
    nothingText: "Try more years, a smaller magnitude or another town.",
    newestFirst: "Newest first",
    strongestFirst: "Strongest first",
    order: "Order",
    newest: "Newest",
    strongest: "Strongest",
    showMore: (n: number) => `Show ${n} more`,
    shown: (n: number, all: number) => `${number(n)} of ${number(all)} shown`,
    grew: "The list grew, not the earthquakes",
    grewText: [
      "Until about 1970, only strong earthquakes here were written down. Then more instruments came, and smaller ones joined the list.",
      "Strong ones were noticed in every decade. Their number goes up and down, but it does not keep growing.",
    ],
    ownScale: "Each column has its own scale.",
    decade: "Decade",
    decadeOf: (from: number, isNow: boolean) => `${from}s${isNow ? " so far" : ""}`,
    allListed: "All listed",
    strongOnes: "Magnitude 6 or more",
  },

  missing: {
    pageTitle: "Page not found",
    page: "This page does not exist",
    pageText: "The address may have a mistake in it.",
    quake: "This earthquake is not in the list",
    quakeText:
      "USGS removes a report when it turns out to be wrong. Or the address has a mistake, or the earthquake was too far from Myanmar.",
    notNow: "This earthquake cannot be shown now",
    notNowText:
      "USGS cannot be reached, and the earthquake is not in the saved list. If it is new, try again in a few minutes.",
    toLatest: "See the latest earthquakes",
  },
};

export type Words = typeof en;
