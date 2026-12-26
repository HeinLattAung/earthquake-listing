import { CITIES, type City } from "../core/cities.ts";
import towns from "./towns.json" with { type: "json" };

/** Every place that can be searched. `npm run update-towns` works out where the small ones are. */
export const TOWNS: readonly City[] = [...CITIES, ...towns].sort((a, b) => a.name.localeCompare(b.name));
