import type { BottomTabBarProps } from "expo-router/js-tabs";
import Activity from "lucide-react-native/icons/activity";
import Clock from "lucide-react-native/icons/clock";
import MapPin from "lucide-react-native/icons/map-pin";
import Shield from "lucide-react-native/icons/shield";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PLAIN } from "../colours.ts";
import { useWords } from "../settings.tsx";
import { Words } from "./text.tsx";

const ICONS = { index: Activity, near: MapPin, history: Clock, safety: Shield };
type Page = keyof typeof ICONS;

/** The same bar as on the website. White on every screen: red belongs to the earthquake, not to the menu. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { site } = useWords();
  const insets = useSafeAreaInsets();
  const labels: Record<Page, string> = {
    index: site.now,
    near: site.near,
    history: site.history,
    safety: site.safety,
  };
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}
    >
      {state.routes.map((route, i) => {
        const page = route.name as Page;
        const Icon = ICONS[page];
        const isCurrent = i === state.index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isCurrent }}
            accessibilityLabel={labels[page]}
            onPress={() => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!isCurrent && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={({ pressed }) => [
              styles.page,
              { borderTopColor: isCurrent ? PLAIN.ink : "transparent" },
              pressed && { backgroundColor: PLAIN.press },
            ]}
          >
            <Icon size={20} color={PLAIN.ink} />
            <Words
              kind={isCurrent ? "barStrong" : "bar"}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {labels[page]}
            </Words>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", backgroundColor: PLAIN.page, borderTopWidth: 1, borderTopColor: PLAIN.control },
  page: { flex: 1, minHeight: 60, marginTop: -1, borderTopWidth: 3, alignItems: "center", justifyContent: "center" },
});
