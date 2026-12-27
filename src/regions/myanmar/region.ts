import type { City } from "../../core/cities.ts";
import type { Region } from "../../core/region.ts";
import land from "./land.json" with { type: "json" };
import towns from "./towns.json" with { type: "json" };

const cities: readonly City[] = [
  { name: "Bago", latitude: 17.34, longitude: 96.48 },
  { name: "Dawei", latitude: 14.08, longitude: 98.19 },
  { name: "Hakha", latitude: 22.65, longitude: 93.61 },
  { name: "Lashio", latitude: 22.93, longitude: 97.75 },
  { name: "Mandalay", latitude: 21.96, longitude: 96.09 },
  { name: "Mawlamyine", latitude: 16.49, longitude: 97.63 },
  { name: "Monywa", latitude: 22.11, longitude: 95.14 },
  { name: "Myitkyina", latitude: 25.38, longitude: 97.4 },
  { name: "Naypyidaw", latitude: 19.75, longitude: 96.1 },
  { name: "Pathein", latitude: 16.78, longitude: 94.73 },
  { name: "Sittwe", latitude: 20.15, longitude: 92.9 },
  { name: "Taunggyi", latitude: 20.78, longitude: 97.04 },
  { name: "Yangon", latitude: 16.8, longitude: 96.16 },
];

export const MYANMAR: Region = {
  id: "myanmar",
  timeZone: "Asia/Yangon",
  hoursAhead: 6.5,
  box: { minlatitude: 8.5, maxlatitude: 29, minlongitude: 91, maxlongitude: 102 },
  abroadKm: 0,
  sources: ["usgs"],
  usgsNames: ["Burma (Myanmar)", "Burma", "Myanmar"],
  cities,
  // `npm run update-towns` works out where the small ones are.
  towns: [...cities, ...towns].sort((a, b) => a.name.localeCompare(b.name)),
  land: land.path,
  map: {
    north: 28.9,
    south: 9.6,
    west: 91.4,
    east: 101.2,
    longitude: 0.945,
    // The southernmost earthquake since 1900 is at 11.7 degrees.
    timelineEnds: 11.3,
    cities: ["Myitkyina", "Mandalay", "Naypyidaw", "Yangon"],
  },
  share: { north: 28.8, west: 92, scale: 29 },
  under: {
    west: 92.1,
    deepWest: 94.8,
    cities: ["Dawei", "Yangon", "Naypyidaw", "Mandalay", "Myitkyina"],
    fewCities: ["Yangon", "Mandalay", "Myitkyina"],
  },
  // Just south of the last ones that followed it.
  named: { id: "us7000pn9s", latitude: 18.3 },
};
