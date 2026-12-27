import type { City } from "../../core/cities.ts";
import type { Region } from "../../core/region.ts";
import land from "./land.json" with { type: "json" };
import towns from "./towns.json" with { type: "json" };

/** From all parts of the country, and more in the north and west, where most earthquakes are. */
const LARGE = [
  "Bangkok",
  "Chiang Mai",
  "Chiang Rai",
  "Hat Yai",
  "Kanchanaburi",
  "Khon Kaen",
  "Lampang",
  "Mae Hong Son",
  "Nakhon Ratchasima",
  "Phitsanulok",
  "Phuket",
  "Surat Thani",
  "Udon Thani",
];
const cities: readonly City[] = towns.filter(({ name }) => LARGE.includes(name));

export const THAILAND: Region = {
  id: "th",
  timeZone: "Asia/Bangkok",
  hoursAhead: 7,
  box: { minlatitude: 4.5, maxlatitude: 21.6, minlongitude: 96, maxlongitude: 106.8 },
  // The strongest ones that shook the north were just across the border, like the 6.9 near Tachilek in 2011.
  abroadKm: 100,
  sources: ["usgs", "tmd"],
  usgsNames: ["Thailand"],
  cities,
  // `scripts/update-thai-towns.ts` makes the list.
  towns,
  land: land.path,
  map: {
    north: 21.6,
    south: 4.4,
    west: 95.9,
    east: 106.9,
    longitude: 0.972,
    timelineEnds: 5.2,
    cities: ["Chiang Mai", "Khon Kaen", "Bangkok", "Phuket"],
  },
  share: { north: 21, west: 96.6, scale: 34 },
  named: { id: "usb000qack", latitude: 18 },
};
