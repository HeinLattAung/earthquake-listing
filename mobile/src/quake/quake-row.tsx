import type { ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { PLAIN } from "../colours.ts";
import { Phrases, useScale, Words } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";
import { useOpen } from "./use-open.ts";

type QuakeRowProps = {
  quake: Earthquake;
  /** For a screen reader, after the magnitude and the place. */
  details: readonly string[];
  /** Below the place. */
  children?: ReactNode;
  /** On the right. With large letters there is no room, and it goes below. */
  side: ReactNode;
};

/** One earthquake in any list. It opens its page. */
export function QuakeRow({ quake, details, children, side }: QuakeRowProps) {
  const t = useWords();
  const open = useOpen();
  const isLarge = useWindowDimensions().fontScale > 1.3;
  const scale = useScale("list");
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => open(quake)}
      accessibilityLanguage={t.lang}
      accessibilityLabel={[t.describeQuake(quake), ...details].filter(Boolean).join(". ")}
      style={({ pressed }) => [rowStyles.row, pressed && { backgroundColor: PLAIN.press }]}
    >
      <Words kind="list" style={{ width: 40 * scale }}>
        {t.magnitude(quake.magnitude)}
      </Words>
      <View style={rowStyles.place}>
        <Phrases>{t.place(quake.place)}</Phrases>
        {children}
        {isLarge && side}
      </View>
      {!isLarge && side}
    </Pressable>
  );
}

export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: PLAIN.line,
  },
  place: { flex: 1 },
  /** Small facts beside each other. */
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16 },
});
