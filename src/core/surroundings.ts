import { type Catalogue, typical } from "./catalogue.ts";
import { DAY, type Earthquake } from "./earthquake.ts";
import { distanceKm } from "./geo.ts";
import { findSequences } from "./sequences.ts";

/** "Here" on the page of one earthquake. */
export const NEARBY_KM = 150;

/** Includes the earthquake itself. */
export function nearby(catalogue: Catalogue, quake: Earthquake): Catalogue {
  return catalogue.filter((other) => distanceKm(other, quake) <= NEARBY_KM);
}

export type Usual = { others: number; asStrong: number; typicalMagnitude: number | null };

/** Answers "is this normal here?" with what is listed, and nothing more. */
export function howUsual(quake: Earthquake, around: Catalogue): Usual {
  const others = around.filter((other) => other.id !== quake.id);
  return {
    others: others.length,
    asStrong: others.filter((other) => other.magnitude >= quake.magnitude).length,
    typicalMagnitude: typical(others).magnitude,
  };
}

export type Group = {
  /** The strongest. */
  main: Earthquake;
  before: Earthquake[];
  /** Newest first. */
  after: Earthquake[];
};

/** The main earthquake of the group this one belongs to, and what came before and after. Null when it stands alone. */
export function findGroup(catalogue: Catalogue, quake: Earthquake): Group | null {
  const found = findSequences(catalogue, 2).find(
    ({ main, others }) => main.id === quake.id || others.some((other) => other.quake.id === quake.id),
  );
  if (!found) return null;
  const { main } = found;
  const others = found.others.map((other) => other.quake).sort((a, b) => b.time - a.time);
  return {
    main,
    before: others.filter((other) => other.time < main.time),
    after: others.filter((other) => other.time >= main.time),
  };
}

/** The first weeks have most of what follows. */
export const FOLLOWED_FOR = 30 * DAY;

/** What USGS often writes when it cannot measure the depth. */
export const isAssumedDepth = (depth: number) => [10, 33, 35].includes(depth);
