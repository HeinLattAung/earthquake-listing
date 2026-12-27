import Info from "lucide-react-native/icons/info";
import { StyleSheet, View } from "react-native";
import { useColours } from "../colours.ts";
import { Phrases } from "./text.tsx";

/** Something the reader should know. No red: here red means an earthquake. */
export function Notice({ title, children }: { title: string; children?: string }) {
  const { ink, control } = useColours();
  return (
    <View accessible accessibilityLiveRegion="polite" style={[styles.notice, { borderColor: control }]}>
      <Info size={20} color={ink} style={styles.icon} />
      <View style={styles.text}>
        <Phrases kind="strong">{title}</Phrases>
        {children && <Phrases colour="soft">{children}</Phrases>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 12,
    marginTop: 16,
  },
  icon: { marginTop: 2 },
  text: { flex: 1 },
});
