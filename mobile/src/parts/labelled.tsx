import type { ReactNode } from "react";
import { View } from "react-native";
import { Words } from "./text.tsx";

/** A visible name above a group of options. */
export function Labelled({ text, children }: { text: string; children: ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      {/* The group has the same name for screen readers. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Words kind="strong">{text}</Words>
      </View>
      {children}
    </View>
  );
}
