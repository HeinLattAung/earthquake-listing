import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ColoursContext, UNDERGROUND } from "../colours.ts";
import { SIDE } from "./screen.tsx";

/** A dark part of a screen, from edge to edge, for what is below the ground. */
export function Underground({ children }: { children: ReactNode }) {
  const { left, right } = useSafeAreaInsets();
  return (
    <ColoursContext value={UNDERGROUND}>
      <View
        style={{
          marginTop: 32,
          marginLeft: -SIDE - left,
          marginRight: -SIDE - right,
          paddingLeft: SIDE + left,
          paddingRight: SIDE + right,
          paddingVertical: 32,
          backgroundColor: UNDERGROUND.page,
        }}
      >
        {children}
      </View>
    </ColoursContext>
  );
}
