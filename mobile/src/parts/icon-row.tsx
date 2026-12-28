import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { Lang } from "../../../src/words/langs.ts";
import { ColoursContext, PLAIN, SEA } from "../colours.ts";
import { Phrases } from "./text.tsx";

type IconRowProps = {
  title: string;
  children: string;
  icon: LucideIcon;
  /** Instead of the light blue behind the icon. */
  colour?: string;
  /** On the blue of the map, for what must not be missed. */
  isUrgent?: boolean;
  /** When it is not the language of the app. */
  lang?: Lang;
  /** Below the text. */
  action?: ReactNode;
};

/** The icon says a part of it to someone who cannot read the text. */
export function IconRow({ title, children, icon: Icon, colour, isUrgent = false, lang, action }: IconRowProps) {
  return (
    <ColoursContext value={isUrgent ? SEA : PLAIN}>
      <View style={[styles.row, isUrgent && styles.urgent]}>
        <View style={[styles.ball, { backgroundColor: colour ?? (isUrgent ? SEA.shallow : PLAIN.selected) }]}>
          <Icon size={24} color={PLAIN.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <Phrases kind="list" lang={lang} accessibilityRole="header">
            {title}
          </Phrases>
          <Phrases lang={lang} colour="soft" style={{ marginTop: 2 }}>
            {children}
          </Phrases>
          {action}
        </View>
      </View>
    </ColoursContext>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 14, paddingVertical: 12 },
  urgent: { marginHorizontal: -4, marginBottom: 8, padding: 16, borderRadius: 16, backgroundColor: SEA.page },
  ball: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
