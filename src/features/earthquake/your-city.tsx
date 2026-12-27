"use client";

import type { Earthquake } from "../../core/earthquake.ts";
import { useRegion } from "../../components/words.tsx";
import { CityPicker } from "./city-picker.tsx";
import { chooseCity, useCity } from "./use-city.ts";

export function YourCity({ quake }: { quake: Earthquake }) {
  const region = useRegion();
  return <CityPicker city={useCity()} quake={quake} onChoose={(name) => chooseCity(region, name)} />;
}
