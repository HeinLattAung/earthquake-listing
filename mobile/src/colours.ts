import { createContext, useContext } from "react";

/** The app has its own theme, cobalt. Red is only for a strong earthquake. A test checks that everything can be read. */
export const PLAIN = {
  page: "#ffffff",
  land: "#dde3fb",
  ink: "#11194a",
  soft: "#4d5682",
  line: "#cdd3ee",
  control: "#7680b0",
  press: "#eef1ff",
  selected: "#e3e8ff",
  shallow: "#946200",
  middle: "#b82a6b",
  deep: "#0b7a62",
};
export type Colours = typeof PLAIN;
export const ALARM: Colours = {
  ...PLAIN,
  page: "#b8152f",
  ink: "#ffffff",
  soft: "#ffffff",
  line: "#e08a98",
  control: "#ffffff",
  press: "#8f0f24",
};
export const UNDERGROUND: Colours = {
  page: "#1b34b8",
  land: "#8c9df0",
  ink: "#ffffff",
  soft: "#ccd5ff",
  line: "#4a62d8",
  control: "#a9b6ff",
  press: "#3049cc",
  selected: "#3049cc",
  shallow: "#ffd84a",
  middle: "#ffa3c7",
  deep: "#7df0d2",
};
/** The map on "Now": the sea has the colour of the ground, and the country lies in it. */
export const SEA: Colours = { ...UNDERGROUND, land: "#3f58d6" };

/** A section can change its surface. Everything inside follows. */
export const ColoursContext = createContext<Colours>(PLAIN);
export const useColours = () => useContext(ColoursContext);
