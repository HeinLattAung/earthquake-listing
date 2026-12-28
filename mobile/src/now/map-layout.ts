import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import { citiesNear, type City } from "../../../src/core/cities.ts";
import type { Earthquake, Point } from "../../../src/core/earthquake.ts";
import { distanceKm, KM_PER_DEGREE } from "../../../src/core/geo.ts";
import { readPlace } from "../../../src/core/place.ts";
import type { Region } from "../../../src/core/region.ts";
import { colourOf, type Dot, type Size } from "../../../src/features/plots/plot.ts";

const SIDE = 20;
const HEADER = 60;
/** The sheet lies this far over the map, because its corners are round. */
export const OVERLAP = 28;
/** Beyond the listed earthquakes the drawing of the neighbours ends. Until there it fades, in degrees. */
const FADE = 2;

/** From here on the dots are smaller, or they would hide the country and each other. */
const MANY = 1500;

export type MapLayout = {
  size: Size;
  /** For an outline in longitude and latitude. */
  land: string;
  at: (point: Point) => { x: number; y: number };
  radius: (quake: Earthquake) => number;
  dots: Dot[];
  /** `label` is what stands there instead of the name. */
  cities: { name: string; label?: string; x: number; y: number; isYours: boolean; isLeft: boolean }[];
  /** Around one place: only what is inside is listed. */
  circle?: { x: number; y: number; r: number; km: number };
  /** Where the neighbours are drawn completely, and how wide the edge is. */
  drawn: { left: number; right: number; top: number; bottom: number; fade: number };
};

const dotRadius = ({ magnitude }: Earthquake) => 1.8 + 0.75 * 1.72 ** (magnitude - 2.6);

/** The strongest first, so they hide no other. */
const dotsOf = (quakes: readonly Earthquake[], at: MapLayout["at"], radius: MapLayout["radius"]): Dot[] =>
  quakes
    .toSorted((a, b) => b.magnitude - a.magnitude)
    .map((quake) => ({ quake, ...at(quake), r: radius(quake), kind: colourOf(quake) }));

type MapInput = { region: Region; quakes: Catalogue; city: City | null; width: number; height: number; top: number };

/** The whole country between the header and the sheet, as large as it fits. */
export function layoutMap({ region, quakes, city, width, height, top }: MapInput): MapLayout {
  const { north, south, west, east, longitude } = region.map;
  const shape = ((east - west) * longitude) / (north - south);
  const room = Math.min(500, Math.max(260, 0.46 * height));
  const mapHeight = Math.min(room, (width - 2 * SIDE) / shape);
  // A wide country needs less, and then the answer comes sooner.
  const space = Math.max(mapHeight, 0.6 * room);
  const perLatitude = mapHeight / (north - south);
  const perLongitude = perLatitude * longitude;
  const left = (width - mapHeight * shape) / 2;
  const first = top + HEADER + (space - mapHeight) / 2;
  const at = (point: Point) => ({
    x: left + (point.longitude - west) * perLongitude,
    y: first + (north - point.latitude) * perLatitude,
  });
  const share = quakes.length > MANY ? 0.6 : 1;
  const radius = (quake: Earthquake) => share * dotRadius(quake);

  const chosen: City[] = city ? [city] : [];
  for (const name of region.map.cities) {
    const next = region.cities.find((c) => c.name === name);
    if (!next || next === city || chosen.length === 4) continue;
    const isFree = chosen.every((c) => {
      const [one, other] = [at(c), at(next)];
      return Math.abs(one.y - other.y) > 22 || Math.abs(one.x - other.x) > 130;
    });
    if (isFree) chosen.push(next);
  }
  return {
    size: { width, height: top + HEADER + space + 20 + OVERLAP },
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${left - west * perLongitude} ${first + north * perLatitude})`,
    at,
    radius,
    dots: dotsOf(quakes, at, radius),
    cities: chosen.map((c) => ({
      name: c.name,
      ...at(c),
      isYours: c === city,
      isLeft: at(c).x > width - 120,
    })),
    drawn: {
      left,
      right: left + mapHeight * shape,
      top: first,
      bottom: first + mapHeight,
      fade: FADE * perLatitude,
    },
  };
}

type AroundInput = Omit<MapInput, "quakes" | "city"> & {
  quakes: readonly Earthquake[];
  /** The middle: a town, the reader or an earthquake. */
  place: Point;
  /** The city of the reader, which can also be the middle. Outside the circle it is not shown. */
  city: City | null;
  /** Instead of the name of the city. */
  label?: string;
  /** In kilometres. */
  within: number;
};

/** The surroundings of one place. The circle is as large as it fits, whatever it stands for. */
export function layoutAround({
  region,
  quakes,
  place,
  city,
  label,
  within,
  width,
  height,
  top,
}: AroundInput): MapLayout {
  const r = Math.min(width / 2 - SIDE, Math.min(460, Math.max(240, 0.42 * height)) / 2);
  const centre = { x: width / 2, y: top + HEADER + r };
  const perLatitude = (r / within) * KM_PER_DEGREE;
  const perLongitude = perLatitude * Math.cos((place.latitude * Math.PI) / 180);
  const at = (point: Point) => ({
    x: centre.x + (point.longitude - place.longitude) * perLongitude,
    y: centre.y - (point.latitude - place.latitude) * perLatitude,
  });
  const size = { width, height: top + HEADER + 2 * r + 24 + OVERLAP };
  const share = quakes.length > MANY ? 0.8 : 1.3;
  const radius = (quake: Earthquake) => share * dotRadius(quake);

  const chosen: City[] = city && distanceKm(city, place) < 0.94 * within ? [city] : [];
  // After the known cities the towns that the table names.
  const mentioned = new Set(quakes.map((quake) => readPlace(quake.place)?.town));
  const others = region.towns.filter((town) => mentioned.has(town.name));
  for (const next of [...citiesNear(region, place), ...others]) {
    if (chosen.length === 6) break;
    // Outside the circle a name would only be in the way.
    if (chosen.includes(next) || distanceKm(next, place) > 0.94 * within) continue;
    const isFree = chosen.every((c) => {
      const [one, other] = [at(c), at(next)];
      return Math.abs(one.y - other.y) > 22 || Math.abs(one.x - other.x) > 130;
    });
    if (isFree) chosen.push(next);
  }
  const { north, south, west, east } = region.map;
  const corner = at({ latitude: north, longitude: west });
  const other = at({ latitude: south, longitude: east });
  return {
    size,
    land: `matrix(${perLongitude} 0 0 ${-perLatitude} ${centre.x - place.longitude * perLongitude} ${centre.y + place.latitude * perLatitude})`,
    at,
    radius,
    dots: dotsOf(quakes, at, radius),
    cities: chosen.map((c) => ({
      name: c.name,
      label: c === city ? label : undefined,
      ...at(c),
      isYours: c === city,
      isLeft: at(c).x > width - 120,
    })),
    circle: { ...centre, r, km: within },
    drawn: { left: corner.x, right: other.x, top: corner.y, bottom: other.y, fade: FADE * perLatitude },
  };
}

/** The intro and the screen use the same one, so that the dot lands in the right place. */
export function useMapLayout(region: Region, quakes: Catalogue, city: City | null): MapLayout {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return useMemo(
    () => layoutMap({ region, quakes, city, width, height, top }),
    [region, quakes, city, width, height, top],
  );
}

type Around = { place: Point; city: City | null; label?: string; within: number };

/** The surroundings of a place, or the whole country as long as there is none. */
export function useAroundLayout(region: Region, quakes: Catalogue, around: Around | null): MapLayout {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return useMemo(
    () =>
      around
        ? layoutAround({ region, quakes, ...around, width, height, top })
        : layoutMap({ region, quakes, city: null, width, height, top }),
    [region, quakes, around, width, height, top],
  );
}
