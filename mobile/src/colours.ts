import { createContext, useContext } from "react";

/** The same values as in src/app/globals.css of the website. A test compares them. DESIGN.md explains them. */
export const PLAIN = {
  page: "#ffffff",
  land: "#dde7df",
  ink: "#17262e",
  soft: "#53636b",
  line: "#c5d0d0",
  control: "#7c8b91",
  press: "#e4ebe7",
  selected: "#dde7df",
  shallow: "#b3263a",
  middle: "#a86a00",
  deep: "#1f6f78",
};
export type Colours = typeof PLAIN;
export const ALARM: Colours = {
  ...PLAIN,
  page: "#b3263a",
  ink: "#ffffff",
  soft: "#ffffff",
  line: "#d9808c",
  control: "#ffffff",
  press: "#8c1b2c",
};
export const UNDERGROUND: Colours = {
  page: "#123c46",
  land: "#7f9f94",
  ink: "#f1f6f3",
  soft: "#b5cbca",
  line: "#3b626a",
  control: "#7fa0a4",
  press: "#225561",
  selected: "#2a5d69",
  shallow: "#ff9276",
  middle: "#f3c65a",
  deep: "#79dcd3",
};

/** A section can change its surface. Everything inside follows. */
export const ColoursContext = createContext<Colours>(PLAIN);
export const useColours = () => useContext(ColoursContext);
