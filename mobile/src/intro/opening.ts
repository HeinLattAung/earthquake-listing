import { createContext, useContext, useState } from "react";
import { Animated } from "react-native";

/** From 0 to 1 while the first screen opens, and 1 ever after. The phone moves it by itself, also while the app is busy. */
export const OpeningContext = createContext<Animated.Value | null>(null);

export function useOpening(): Animated.Value {
  const given = useContext(OpeningContext);
  const [open] = useState(() => new Animated.Value(1, { useNativeDriver: true }));
  return given ?? open;
}
