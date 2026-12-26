"use client";

import type { Earthquake } from "../../core/earthquake.ts";
import { CityPicker } from "./city-picker.tsx";
import { chooseCity, useCity } from "./use-city.ts";

export function YourCity({ quake }: { quake: Earthquake }) {
  return <CityPicker city={useCity()} quake={quake} onChoose={chooseCity} />;
}
