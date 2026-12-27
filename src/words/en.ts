import { type Catalogue, strongest } from "../core/catalogue.ts";
import type { City } from "../core/cities.ts";
import type { DepthKind } from "../core/depth.ts";
import type { Earthquake, Point } from "../core/earthquake.ts";
import { type Filters, FIRST_YEAR, NEAR_KM } from "../core/filters.ts";
import { distanceKm } from "../core/geo.ts";
import type { Order } from "../core/near.ts";
import type { Period } from "../core/period.ts";
import { couldReport } from "../core/reports.ts";
import { type Group, isAssumedDepth, NEARBY_KM, type Usual } from "../core/surroundings.ts";
import type { Region } from "../core/region.ts";
import { momentOf, spanOf } from "../core/time.ts";
import type { Lang } from "./langs.ts";
import { EN_MONTHS as MONTHS, enRegion } from "./regions.ts";

const number = (value: number) => value.toLocaleString("en");
const magnitude = (value: number) => value.toFixed(1);
const count = (value: number, one: string, many = `${one}s`) => `${number(value)} ${value === 1 ? one : many}`;
const earthquakes = (value: number) => count(value, "earthquake");

const shortMonth = (month: number) => MONTHS[month]!.slice(0, 3);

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

const describeDistance = (quake: Point, city: City) =>
  `${number(Math.round(distanceKm(city, quake)))} km from ${city.name}`;

/** What is only true for some earthquakes. */
const describePosition = ({ zone, nearBorder }: Earthquake): string | null =>
  zone === "offshore" ? "Offshore" : nearBorder ? "Near the border" : zone === "abroad" ? "Across the border" : null;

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

function describeDepth({ depth, source }: Earthquake): string {
  if (depth === null) return "USGS does not know how deep it was.";
  const effect =
    depth < 30
      ? "Shallow earthquakes shake the ground right above them the most."
      : depth <= 70
        ? "At this depth the shaking right above it is weaker than from a shallow earthquake of the same size."
        : "Deep earthquakes are often felt far away, but less strongly right above them.";
  return isAssumedDepth(depth) && !source
    ? `${effect} USGS often writes ${depth} km when it cannot measure the depth.`
    : effect;
}

const PERIOD_WORDS: Record<Period, string> = {
  "1y": "in the last year",
  "10y": "in the last 10 years",
  all: "since 1900",
};

/** Every word of the site for one region. my.ts has the same shape, so TypeScript finds what is missing there. */
export function en(region: Region) {
  const { id, timeZone } = region;
  const words = enRegion(region);
  const { name: plain, inText: name = plain, clock = plain } = words;

  function formatTime(time: number): string {
    const { year, month, day, clock } = momentOf(time, timeZone);
    return `${day} ${MONTHS[month]} ${year} at ${clock}`;
  }

  /** Short, for lists: "19 Dec 2026". */
  function formatDay(time: number): string {
    const { year, month, day } = momentOf(time, timeZone);
    return `${day} ${shortMonth(month)} ${year}`;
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

  return {
    lang: "en" as Lang,
    region: id,
    country: plain,
    /** For numbers next to a picture or in a choice. */
    plain: (value: number) => String(value),
    year: (year: number) => String(year),
    /** How far the years of this calendar are ahead, so that a timeline has round ones. */
    yearsAhead: 0,
    /** Between two facts. */
    comma: ", ",
    number,
    magnitude,
    shortMonth,
    formatTime,
    formatDay,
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
      name: words.site,
      /** For the browser tab. %s is the page. */
      titles: `%s, ${words.site}`,
      description: `The latest earthquakes in and near ${name}, and every one listed since 1900.`,
      skip: "Skip to content",
      menu: "Main",
      now: "Now",
      near: "Near me",
      history: "History",
      safety: "What to do",
      /** After a strong earthquake. */
      safetyNow: "What to do now",
      footer: words.footer,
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
      gap: "Some weak earthquakes are missing",
      gapSince: (time: number) => words.service!.gapSince(formatTime(time)),
      earthquakes: "Earthquakes",
    },

    now: {
      latest: (time: number, now: number) =>
        `The latest earthquake was ${timeAgo(time, now)}, on ${formatTime(time)} ${clock} time.`,
      strong(quake: Earthquake, since: Catalogue, now: number) {
        const ago = timeAgo(quake.time, now);
        const what =
          since.length === 0
            ? "More earthquakes can follow."
            : `${count(since.length, "more earthquake", "more earthquakes")} since, the strongest ${magnitude(strongest(since, 1)[0]!.magnitude)}.`;
        return [
          `${ago[0]!.toUpperCase()}${ago.slice(1)}, on ${formatTime(quake.time)} ${clock} time.`,
          quake.depth !== null && `${depthOf(quake.depth)}.`,
          what,
        ]
          .filter(Boolean)
          .join(" ");
      },
      checked: (time: number, now: number) =>
        `Checked with ${words.services} ${timeAgo(time, now)}. A new earthquake can take a while to appear.`,
      count: (n: number, period: Period) => `${earthquakes(n)} ${PERIOD_WORDS[period]}`,
      mostly: words.mostly,
      periodShown: "Period shown",
      periods: { "1y": "1 year", "10y": "10 years", all: "Since 1900" } satisfies Record<Period, string>,
      loadingHistory: "Loading earthquakes since 1900…",
      theLatest: "The latest earthquake",
      strongestThisWeek: "The strongest this week",
      under: "Under the surface",
      underText: words.underText,
      underNote:
        "Depth is stretched so it can be seen, and the depth lines fit the deep earthquakes in the west. When USGS cannot measure a depth it often writes 10 or 35 km, so some earthquakes form flat layers.",
      latestList: "Latest",
      strongestList: (period: Period) => `Strongest ${PERIOD_WORDS[period]}`,
      searchAll: "Search all earthquakes since 1900",
      nothingListed: `USGS lists no earthquake in or near ${name} since 1900`,
      nothingListedText: "You may still have felt one. In most countries weak ones are missing.",
    },

    plots: {
      axis: `Map of ${name} beside a timeline. Both share the north to south axis. The lists below have the same earthquakes.`,
      local: "Map of the surroundings beside a timeline. Both share the north to south axis.",
      across: `Map of ${name} above a timeline. Both share the west to east axis, and the newest are at the top. The lists below have the same earthquakes.`,
      depth: `${plain} lying flat, with each earthquake drawn below the surface at its depth.`,
      section: "A cut through the ground from west to east, with each earthquake at its depth.",
      named: words.named,
    },

    page: {
      notFound: "Earthquake not found",
      description: (quake: Earthquake) =>
        `${formatTime(quake.time)} ${clock} time${quake.depth === null ? "" : `, ${depthOf(quake.depth)}`}. See where it was, how far from your city, and what followed.`,
      imageAlt: `The earthquake on a map of ${name}`,
      /** The time stays right while the page is open, so it is given apart. */
      when: (time: number, ago: string) => `${formatTime(time)} ${clock} time, ${ago}.`,
      position: {
        offshore: "It was offshore.",
        border: "It was near the border, so it may have been on the other side.",
        abroad: "It was across the border, in a neighbouring country.",
      },
      savedOn: (time: number) => `USGS cannot be reached. This is what was known on ${formatTime(time)}.`,
      share: "Share",
      copied: "Link copied",
      copyFailed: "Could not copy. Use the address of this page.",
      tellUsgs: "Tell USGS if you felt it",
      moreAtUsgs: "More at USGS",
      moreAtService: words.service?.more ?? "",
      whoFelt: "Who felt it",
      noReports: "People could not report to USGS yet.",
      onlyService: words.service ? `Only ${words.service.name} lists it, so nobody could report it to USGS.` : "",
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

    near: {
      title: "Earthquakes near me",
      description: `Choose a town in ${name} or use your location, and see the earthquakes around it.`,
      ask: "How close was it?",
      askText: "Choose a town or use your location, and see the earthquakes around it.",
      town: "Town",
      typeTown: words.typeTown,
      locate: "Use my location",
      privacy: "Your location stays on this device. It is not sent and not saved.",
      /** In a sentence: "near you". */
      you: "you",
      /** Beside the map. */
      yourPlace: "You",
      latest: (place: string, distance: string) => `The latest earthquake near ${place} was ${distance} away`,
      what: (quake: Earthquake, now: number) =>
        `${describeQuake(quake)}. ${formatTime(quake.time)} ${clock} time, ${timeAgo(quake.time, now)}.`,
      nearest: (quake: Earthquake, distance: string, period: Period) =>
        `The nearest ${PERIOD_WORDS[period]} was ${distance} away: magnitude ${magnitude(quake.magnitude)}, on ${formatDay(quake.time)}.`,
      alsoNearest: (period: Period) => `It was also the nearest ${PERIOD_WORDS[period]}.`,
      onlyOne: (period: Period) => `It is the only one listed ${PERIOD_WORDS[period]}.`,
      none: (place: string, radius: number, period: Period) =>
        `No earthquake is listed within ${radius}\u00a0km of ${place} ${PERIOD_WORDS[period]}`,
      noneText: words.nothingNear,
      wider: (radius: number) => `Look within ${radius}\u00a0km`,
      radius: "Within (km)",
      period: "Period",
      count: (n: number, radius: number, period: Period) =>
        `${earthquakes(n)} within ${radius}\u00a0km ${PERIOD_WORDS[period]}`,
      orders: { newest: "Newest", nearest: "Nearest", strongest: "Strongest" } satisfies Record<Order, string>,
      km: "km",
      /** For screen readers, after the distance in a list. */
      away: "away",
      far: `You seem to be far from ${name}`,
      farText: `This site only lists earthquakes in and around ${name}. You can still choose a town.`,
      failed: "Your location is not available",
      failedText: "The browser did not share it. Choose the nearest town instead.",
      rough: (km: number) => `Your location is only known to about ${number(km)} km`,
      roughText: "The distances can be wrong by as much. Choose your town for better ones.",
      map: "Map of the surroundings with a circle, beside a timeline. Both share the north to south axis. The list below has the same earthquakes.",
    },

    alerts: {
      page: "Notifications",
      description: "A notification after an earthquake near your town, on your phone or computer.",
      title: (quake: Point & Pick<Earthquake, "magnitude">, city: City) =>
        `Magnitude ${magnitude(quake.magnitude)}, ${describeDistance(quake, city)}`,
      body: (quake: Pick<Earthquake, "place" | "time">) => `${quake.place}. ${formatTime(quake.time)} ${clock} time.`,
      heading: "Hear about earthquakes near you",
      text: "Choose a town. When USGS lists an earthquake around it, you get a notification, also on the lock screen.",
      notAWarning:
        "They come after the shaking, not before. USGS needs minutes to list an earthquake, sometimes hours.",
      town: "Town",
      radius: "Distance (km)",
      radii: (radius: number) => (radius === 0 ? `All of ${name}` : `${radius}`),
      magnitude: "Magnitude",
      /** On other pages, to this one. */
      link: "Get notifications",
      turnOn: "Turn on notifications",
      save: "Save changes",
      turnOff: "Turn off",
      on: "Notifications are on",
      /** On the pages of other countries. */
      elsewhere: (city: City) => `They are for ${city.name}. When you choose a town here, they change to it.`,
      choice: (radius: number, least: number, city: City) =>
        radius === 0
          ? `Magnitude ${least} or more, anywhere in and around ${name}.`
          : `Magnitude ${least} or more, within ${radius}\u00a0km of ${city.name}.`,
      privacy:
        "Our server keeps an address that Google, Apple, Mozilla or Microsoft made for this device, and what you chose here. No name and no location. Turning them off deletes it.",
      refused: "Notifications are blocked",
      refusedText: "Allow them in the settings of your browser or phone, then try again.",
      settings: "Open settings",
      failed: "Notifications could not be changed",
      failedText: "Check your connection, then try again. What you had before still counts.",
      late: "The notifications are late",
      lateText: "Our server has not reached USGS for a while. Look at the list for the newest earthquakes.",
      cannot: "This browser cannot show notifications",
      cannotText: "Try Chrome, Edge, Firefox or Safari, and not a private window.",
      /** Only in the app, when it runs without Google's message service. */
      cannotApp: "Notifications do not work on this phone",
      cannotAppText: "They need the Google Play services.",
      iphone: "First add this site to your home screen",
      iphoneSteps: [
        "Touch the Share button in Safari.",
        "Choose “Add to Home Screen”.",
        "Open the site from the new icon, and come back to this page.",
      ],
      iphoneText: "An iPhone only allows notifications this way. It needs iOS 16.4 or newer.",
    },

    history: {
      description: `Every earthquake listed in and near ${name} since 1900. Search by town, year, magnitude and depth.`,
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
      grewText: words.grew,
      ownScale: "Each column has its own scale.",
      decade: "Decade",
      decadeOf: (from: number, isNow: boolean) => `${from}s${isNow ? " so far" : ""}`,
      allListed: "All listed",
      strongOnes: "Magnitude 6 or more",
    },

    countries: {
      title: "All countries",
      description: "Earthquakes in every country and territory of the world, from USGS.",
      text: (n: number) =>
        `${n} countries and territories, each with its earthquakes since 1900. This site opens with the one you choose here.`,
      search: "Country",
      example: "For example Japan",
      none: "No country with this name",
      noneText: "Try the English name, or only its first letters.",
      found: (n: number) => (n === 1 ? "1 country found" : `${n} countries found`),
      strongest: "Beside each name: the magnitude and year of the strongest earthquake in or near it since 1900.",
      strongestOf: (value: number, year: number) => `${magnitude(value)} in ${year}`,
      nothing: "None listed",
      current: "You are here",
      borders:
        "The borders only sort the earthquakes. They come from Natural Earth and do not say who a place should belong to. Names are the usual English ones of Unicode.",
    },

    missing: {
      pageTitle: "Page not found",
      page: "This page does not exist",
      pageText: "The address may have a mistake in it.",
      quake: "This earthquake is not in the list",
      quakeText: `${words.remove} when it turns out to be wrong. Or the address has a mistake, or the earthquake was too far from ${name}.${words.service?.forgets ? ` ${words.service.forgets}` : ""}`,
      notNow: "This earthquake cannot be shown now",
      notNowText:
        "USGS cannot be reached, and the earthquake is not in the saved list. If it is new, try again in a few minutes.",
      toLatest: "See the latest earthquakes",
    },
  };
}

export type Words = ReturnType<typeof en>;
