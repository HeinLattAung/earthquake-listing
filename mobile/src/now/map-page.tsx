import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { type ReactNode, type Ref, useMemo, useState } from "react";
import { Animated, type RefreshControlProps, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ALARM, ColoursContext, PLAIN, SEA } from "../colours.ts";
import { useOpening } from "../intro/opening.ts";
import { Header } from "../parts/header.tsx";
import { type ScrollRef, SIDE } from "../parts/screen.tsx";
import { useBarSpace } from "../parts/tab-bar.tsx";
import { type MapLayout, OVERLAP } from "./map-layout.ts";

type MapPageProps = {
  layout: MapLayout;
  map: ReactNode;
  /** A page on top of the screens with the bar. It has a way back instead of the bar. */
  isPage?: boolean;
  /** The top of the sheet is red after a strong earthquake. */
  isAlarm?: boolean;
  /** At the top of the sheet: the answer. */
  top: ReactNode;
  children?: ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  scroller?: Ref<ScrollRef>;
};

/** A map that fills the top of the screen, and a sheet that slides over it. */
export function MapPage({ layout, map, isPage = false, isAlarm = false, ...props }: MapPageProps) {
  const { top, children, refreshControl, scroller } = props;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const open = useOpening();
  const space = useBarSpace();
  const { height } = useWindowDimensions();
  const [scrolled] = useState(() => new Animated.Value(0, { useNativeDriver: true }));
  /** What lies under the clock of the phone. */
  const [under, setUnder] = useState<"map" | "top" | "rest">("map");
  const [topHeight, setTopHeight] = useState(Infinity);
  const colours = isAlarm ? ALARM : PLAIN;
  const sides = { paddingLeft: SIDE + insets.left, paddingRight: SIDE + insets.right };
  const start = layout.size.height - OVERLAP;
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrolled } } }], {
        useNativeDriver: true,
        listener: ({ nativeEvent }: { nativeEvent: { contentOffset: { y: number } } }) => {
          const past = nativeEvent.contentOffset.y - start + insets.top;
          setUnder(past < 0 ? "map" : past < topHeight ? "top" : "rest");
        },
      }),
    [scrolled, start, insets.top, topHeight],
  );
  return (
    <View style={styles.page}>
      {isFocused && <StatusBar style={under === "map" || (under === "top" && isAlarm) ? "light" : "dark"} />}
      <Animated.ScrollView
        ref={scroller}
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.grow}
        // More than 16 would drop events, also the last one, and the map would stop in the wrong place.
        scrollEventThrottle={16}
        onScroll={onScroll}
      >
        <ColoursContext value={SEA}>
          {/* The map goes slower than the sheet, so the sheet slides over it. */}
          <Animated.View
            style={{
              transform: [
                {
                  translateY: scrolled.interpolate({
                    inputRange: [0, start],
                    outputRange: [0, start * 0.45],
                    extrapolate: "clamp",
                  }),
                },
              ],
            }}
          >
            {map}
            <Animated.View style={[styles.header, sides, { top: insets.top, opacity: open }]}>
              <Header hasBack={isPage} />
            </Animated.View>
          </Animated.View>
        </ColoursContext>
        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [
                {
                  translateY: open.interpolate({ inputRange: [0, 1], outputRange: [Math.max(200, height - start), 0] }),
                },
              ],
            },
          ]}
        >
          <ColoursContext value={colours}>
            <View
              onLayout={({ nativeEvent }) => setTopHeight(nativeEvent.layout.height)}
              style={[styles.top, sides, { backgroundColor: colours.page, paddingBottom: isAlarm ? 28 : 12 }]}
            >
              {top}
            </View>
          </ColoursContext>
          <View style={[styles.grow, sides, { paddingBottom: isPage ? 40 + insets.bottom : space + 12 }]}>
            {children}
          </View>
        </Animated.View>
      </Animated.ScrollView>
      {/* The text of the sheet does not run into the clock. */}
      {under !== "map" && (
        <View
          pointerEvents="none"
          style={[styles.clock, { height: insets.top, backgroundColor: under === "top" ? colours.page : PLAIN.page }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: SEA.page },
  grow: { flexGrow: 1 },
  clock: { position: "absolute", top: 0, left: 0, right: 0 },
  header: { position: "absolute", left: 0, right: 0 },
  sheet: {
    flexGrow: 1,
    marginTop: -OVERLAP,
    backgroundColor: PLAIN.page,
    borderTopLeftRadius: OVERLAP,
    borderTopRightRadius: OVERLAP,
    overflow: "hidden",
  },
  top: { paddingTop: 26 },
});
