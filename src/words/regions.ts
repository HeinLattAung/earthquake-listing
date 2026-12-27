import type { Service } from "../core/earthquake.ts";
import type { Region, RegionId } from "../core/region.ts";
import { momentOf } from "../core/time.ts";

/** What differs from country to country. en.ts builds all other sentences around the name. */
export type RegionWords = {
  name: string;
  /** Inside a sentence, when that is different: "the Philippines". */
  inText?: string;
  /** Whose time it is, when that is a city. */
  clock?: string;
  /** Who lists its earthquakes. */
  services: string;
  /** The beginning of a sentence: they do so when a report was wrong. */
  remove: string;
  /** The name of the site. */
  site: string;
  footer: string;
  /** What the picture under the surface shows. */
  underText?: string;
  /** Under the number of earthquakes. */
  mostly: string;
  /** When nothing is listed near a place. */
  nothingNear: string;
  /** Why the list is longer today. */
  grew: readonly string[];
  /** The earthquake with a name of its own. */
  named?: string;
  /** In the empty search field. */
  typeTown: string;
  /** The official service that is asked next to USGS. */
  service?: ServiceWords;
};

export type ServiceWords = {
  name: string;
  /** The link to more about an earthquake that only this service lists. */
  more: string;
  gapSince: (time: string) => string;
  /** Where an earthquake leaves the list after a while, with its page. */
  forgets?: string;
};

const STILL_HERE = "What USGS lists is still here.";
/** These two only give their latest earthquakes, so without them all weak ones are missing, whatever the time. */
const notNow = (service: string) => () => `${service} does not answer now. ${STILL_HERE}`;

const TMD_WORDS: ServiceWords = {
  name: "the Thai service",
  more: "Latest at the Thai service (in Thai)",
  // It may answer: without the key, it only gives its ten newest.
  gapSince: (time) => `Some that only the Thai service lists are missing since ${time}. ${STILL_HERE}`,
};

type OfficialWords = ServiceWords & {
  /** In the footer, as the service asks for it. */
  credit: string;
  /** What it adds to the list. */
  adds: string;
  nothingNear: string;
};

/** Thailand has its own sentences. */
const OFFICIAL: Record<Exclude<Service, "tmd">, OfficialWords> = {
  jma: {
    name: "the Japanese service",
    more: "Latest at the Japanese service",
    gapSince: notNow("The Japanese service"),
    forgets: "The Japanese service lists an earthquake for about 30 days.",
    credit: "based on the list of the Japan Meteorological Agency (JMA, www.jma.go.jp), which we edited",
    adds: "The Japanese service adds those that people felt in about the last 30 days.",
    nothingNear:
      "The weakest ones are only here when people felt them in about the last 30 days. A new one can take a while to appear.",
  },
  geonet: {
    name: "GeoNet",
    more: "More at GeoNet",
    gapSince: (time) => `GeoNet has not answered since ${time}. ${STILL_HERE}`,
    credit:
      "from the New Zealand GeoNet programme and its sponsors NHC, Earth Sciences NZ, LINZ, NEMA and MBIE (CC BY 3.0 NZ)",
    adds: "GeoNet, the service of New Zealand, adds those from magnitude 3 on.",
    nothingNear:
      "This list has few below magnitude 3. You may have felt a weaker one, and a new one can take a while to appear.",
  },
  bmkg: {
    name: "the Indonesian service",
    more: "Latest at the Indonesian service (in Indonesian)",
    gapSince: notNow("The Indonesian service"),
    forgets: "The Indonesian service only lists its latest ones, so an earthquake can leave the list after some days.",
    credit: "from the Indonesian Agency for Meteorology, Climatology and Geophysics (BMKG)",
    adds: "The Indonesian service adds the latest 15 that people felt.",
    nothingNear:
      "Below magnitude 5, only the latest ones that people felt are here. You may have felt another one, and a new one can take a while to appear.",
  },
};

const EN_REGIONS: Record<RegionId, RegionWords> = {
  myanmar: {
    name: "Myanmar",
    services: "USGS",
    remove: "USGS removes a report",
    site: "Myanmar earthquakes",
    footer:
      "Earthquakes from the US Geological Survey, which lists few below magnitude 4 in Myanmar. You can feel shaking that never appears here. This is not a warning service.",
    underText:
      "The country seen from the east, with north to the right. Many shallow earthquakes follow the Sagaing fault. The deep ones are where the Indian plate sinks below Myanmar.",
    mostly: "Mostly magnitude 4 and above. USGS lists few smaller ones here.",
    nothingNear:
      "USGS lists few earthquakes below magnitude 4 here. You may have felt one that is not in the list, and a new one can take a while to appear.",
    grew: [
      "Until about 1970, only strong earthquakes here were written down. Then more instruments came, and smaller ones joined the list.",
      "Strong ones were noticed in every decade. Their number goes up and down, but it does not keep growing.",
    ],
    named: "2025 Mandalay earthquake",
    typeTown: "For example Kyaukse",
  },
  th: {
    name: "Thailand",
    services: "USGS and the Thai service",
    remove: "USGS and the Thai service remove a report",
    site: "Thailand earthquakes",
    footer:
      "Earthquakes from the Thai Meteorological Department (TMD) and the US Geological Survey (USGS). Towns from GeoNames. You can feel shaking that never appears here. This is not a warning service.",
    mostly: "Since 2026 with the weak ones that the Thai service lists. Many are too weak to feel.",
    nothingNear:
      "Before 2026 the list has few earthquakes below magnitude 4 here. You may have felt one that is not in it, and a new one can take a while to appear.",
    grew: [
      "Until about 1970, only strong earthquakes here were written down. Then more instruments came, and smaller ones joined the list.",
      "From 2026 on it also has what the Thai service lists, and that is hundreds of weak ones each year. The ground did not become more active.",
    ],
    named: "2014 Chiang Rai earthquake",
    typeTown: "For example Mae Lao",
    service: TMD_WORDS,
  },
};

export const EN_MONTHS = [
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

/** These need "the" inside a sentence, and so does every group of islands. */
const WITH_THE =
  /^(United |Netherlands|Caribbean Netherlands|Philippines|Bahamas|Maldives|Seychelles|Comoros|Gambia|Dominican Republic|Central African Republic|Republic of the Congo|DR Congo|Isle of Man)| Islands$/;

/** For every country without sentences of its own. They only say what is true everywhere. */
function describeCountry({ facts, least = 0, lately, sources }: Region): RegionWords {
  const { name, clock, town } = facts!;
  const weakest = lately?.least ?? least;
  const since = lately && momentOf(lately.from, "UTC");
  const [service] = sources.flatMap((source) => (source === "usgs" || source === "tmd" ? [] : OFFICIAL[source]));
  const from = since && `${EN_MONTHS[since.month]} ${since.year}`;
  return {
    name,
    inText: WITH_THE.test(name) ? `the ${name}` : name,
    clock,
    services: service ? `USGS and ${service.name}` : "USGS",
    remove: service ? `USGS and ${service.name} remove a report` : "USGS removes a report",
    site: `${name} earthquakes`,
    footer: `Earthquakes from the US Geological Survey (USGS)${service ? `, and ${service.credit}` : ", which lists few weak ones in most countries"}. Borders from Natural Earth, towns from GeoNames. You can feel shaking that never appears here. This is not a warning service.`,
    mostly: [
      lately
        ? `Magnitude ${least} and above. Weaker ones${weakest > 0 ? `, from ${weakest} on,` : ""} are listed only since ${from}, so there are more dots.`
        : least > 0
          ? `Magnitude ${least} and above.`
          : "Everything that USGS lists here. Weak ones are often missing.",
      service?.adds,
    ]
      .filter(Boolean)
      .join(" "),
    nothingNear: service
      ? service.nothingNear
      : weakest > 0
        ? `This list has nothing below magnitude ${weakest}. You may have felt a weaker one, and a new one can take a while to appear.`
        : "USGS lists few weak earthquakes in most countries. You may have felt one that is not in the list, and a new one can take a while to appear.",
    grew: [
      "In most places, only strong earthquakes were written down until about 1970. Then more instruments came, and smaller ones joined the list.",
      lately
        ? `There are many earthquakes here, so this list begins at magnitude ${least}. Only since ${from} it has weaker ones too.`
        : least > 0
          ? `There are many earthquakes here, so this list begins at magnitude ${least}.`
          : "More earthquakes in a later decade do not mean that the ground became more active.",
    ],
    typeTown: `For example ${town}`,
    service,
  };
}

export const enRegion = (region: Region): RegionWords => EN_REGIONS[region.id] ?? describeCountry(region);
