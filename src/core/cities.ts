import type { Point } from "./earthquake.ts";

export type City = Point & { name: string };

export const CITIES: readonly City[] = [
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
