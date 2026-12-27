import type { City } from "./cities.ts";
import type { Source } from "./earthquake.ts";

/** A country as the site shows it. Its borders and its earthquakes are apart, because they are large. */
export type Region = {
  id: RegionId;
  timeZone: string;
  /** Ahead of UTC. The year begins there so much earlier. */
  hoursAhead: number;
  /** For USGS: the country and 100 km of sea. The exact shape is checked afterwards. */
  box: { minlatitude: number; maxlatitude: number; minlongitude: number; maxlongitude: number };
  /** How far behind the border an earthquake still belongs to the list. */
  abroadKm: number;
  /** The services that list its earthquakes: USGS, and at most one more. */
  sources: readonly Source[];
  /**
   * USGS lists too many for a page where the ground is active. Then only from these magnitudes on:
   * since 1900, and from a time on, when weaker ones are listed too.
   */
  least?: number;
  lately?: { least: number; from: number };
  /** What USGS writes after a town here, the longest first. */
  usgsNames: readonly string[];
  /** Large ones, always offered. */
  cities: readonly City[];
  /** Every place that can be searched, with the cities. */
  towns: readonly City[];
  /** For the sentences of a country that has none of its own in words/regions.ts. */
  facts?: {
    name: string;
    /** Whose time it is: the country, or a city where a country has several. */
    clock: string;
    /** One to search for. */
    town: string;
  };
  /** The outline that is drawn, in longitude and latitude: "M92.5 21.9L92.6 22Z". */
  land: string;
  /** The other land on the map, drawn lighter. */
  around?: string;
  map: {
    /** The far ends of the listed earthquakes, with a little sea around them. */
    north: number;
    south: number;
    west: number;
    east: number;
    /** One degree of longitude is this much of one degree of latitude in the middle of the country. */
    longitude: number;
    /** Just south of the southernmost earthquake. */
    timelineEnds: number;
    /** The most important first. Those too close to another are left out. */
    cities: readonly string[];
  };
  /** For shared links: the north-western corner, and the pixels for one degree. */
  share: { north: number; west: number; scale: number };
  /** The country lying flat, with the earthquakes below it. Not where nearly all are shallow. */
  under?: {
    /** The western end of the land. */
    west: number;
    /** Most deep earthquakes are here, so the depth lines are right for this longitude. */
    deepWest: number;
    cities: readonly string[];
    /** On a phone. */
    fewCities: readonly string[];
  };
  /** An earthquake known by a name of its own, which is written at this latitude. */
  named?: { id: string; latitude: number };
};

/** The code of the country, like "jp", which is also its address. Myanmar was here first and has its name. */
export type RegionId = string;

/** From the code of a country, as networks and phones give it. "my" is Burmese here, so Malaysia has its name. */
export const idOfCode = (code: string): RegionId =>
  ({ MM: "myanmar", MY: "malaysia" })[code.toUpperCase()] ?? code.toLowerCase();
