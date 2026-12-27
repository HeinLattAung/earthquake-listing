"use client";

import { useRegion, useWords } from "../../components/words.tsx";
import { cn } from "cn";
import type { Earthquake } from "../../core/earthquake.ts";
import { citiesNear } from "../../core/cities.ts";
import { distanceKm } from "../../core/geo.ts";
import { useCity } from "../earthquake/use-city.ts";

const ROWS = 6;

/** The nearest large cities, and always the visitor's own town. */
export function CityDistances({ quake }: { quake: Earthquake }) {
  const t = useWords();
  const region = useRegion();
  const yours = useCity();
  const near = citiesNear(region, quake);
  const cities = yours && !near.includes(yours) ? [...near, yours] : near;
  const sorted = cities.map((city) => ({ city, km: distanceKm(city, quake) })).sort((a, b) => a.km - b.km);
  const shown = sorted.slice(0, ROWS);
  if (yours && !shown.some(({ city }) => city === yours)) shown[ROWS - 1] = sorted.find(({ city }) => city === yours)!;

  return (
    <section>
      <h2 className="type-list mb-2">{t.page.distances}</h2>
      <ul className="-mx-2">
        {shown.map(({ city, km }) => (
          <li
            key={city.name}
            className={cn(
              "flex justify-between gap-4 border-t border-line px-2 py-2.5",
              city === yours && "font-strong",
            )}
          >
            <span>
              {t.town(city.name)}
              {city === yours && <span className="text-soft"> {t.page.isYourCity}</span>}
            </span>
            <span>{t.page.km(km)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
