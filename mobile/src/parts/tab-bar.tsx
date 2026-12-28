import type { BottomTabBarProps } from "expo-router/js-tabs";
import Activity from "lucide-react-native/icons/activity";
import Clock from "lucide-react-native/icons/clock";
import MapPin from "lucide-react-native/icons/map-pin";
import Shield from "lucide-react-native/icons/shield";
import { Animated, Pressable, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PLAIN } from "../colours.ts";
import { useOpening } from "../intro/opening.ts";
import { useWords } from "../settings.tsx";
import { Words } from "./text.tsx";

const ICONS = { index: Activity, near: MapPin, history: Clock, safety: Shield };
type Page = keyof typeof ICONS;

const HEIGHT = 64;
const GAP = 10;
/** The bar floats over the end of every screen, so that must leave this much free. */
export const useBarSpace = () => useSafeAreaInsets().bottom + GAP + HEIGHT + 16;

/** The pages of the website. White on every screen: red belongs to the earthquake, not to the menu. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { site } = useWords();
  const insets = useSafeAreaInsets();
  const open = useOpening();
  const labels: Record<Page, string> = {
    index: site.now,
    near: site.near,
    history: site.history,
    safety: site.safety,
  };
  return (
    <Animated.View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          bottom: insets.bottom + GAP,
          left: insets.left + 12,
          right: insets.right + 12,
          transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [HEIGHT + 80, 0] }) }],
        },
      ]}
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
              pressed && { backgroundColor: PLAIN.press },
              isCurrent && { backgroundColor: PLAIN.ink },
            ]}
          >
            <Icon size={20} color={isCurrent ? PLAIN.page : PLAIN.ink} />
            <Words
              kind={isCurrent ? "barStrong" : "bar"}
              colour={isCurrent ? "page" : "ink"}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {labels[page]}
            </Words>
          </Pressable>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    flexDirection: "row",
    minHeight: HEIGHT,
    padding: 4,
    borderRadius: HEIGHT / 2,
    borderWidth: 1,
    borderColor: PLAIN.control,
    backgroundColor: PLAIN.page,
  },
  page: {
    flex: 1,
    minHeight: 54,
    paddingHorizontal: 4,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
});
