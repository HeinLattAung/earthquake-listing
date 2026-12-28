import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ComponentRef, ReactNode, Ref } from "react";
import { type RefreshControlProps, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ALARM, ColoursContext, PLAIN, SEA } from "../colours.ts";
import { Header } from "./header.tsx";
import { useBarSpace } from "./tab-bar.tsx";

/** From the edge of the screen to the text. */
export const SIDE = 16;

export type ScrollRef = ComponentRef<typeof ScrollView>;

type ScreenProps = {
  /** The top is red after a strong earthquake. */
  isAlarm?: boolean;
  /** The top has the blue of the map, and the rest is a sheet with round corners as on the map screens. */
  isDeep?: boolean;
  /** A page on top of the screens with the bar. It has a way back instead of the bar. */
  isPage?: boolean;
  /** Below the name of the app, on the same surface. */
  top: ReactNode;
  children?: ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /** To scroll to a part of the page. */
  scroller?: Ref<ScrollRef>;
};

export function Screen({ isAlarm = false, isDeep = false, isPage = false, ...props }: ScreenProps) {
  const { top, children, refreshControl, scroller } = props;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const space = useBarSpace();
  const colours = isAlarm ? ALARM : isDeep ? SEA : PLAIN;
  const sides = { paddingLeft: SIDE + insets.left, paddingRight: SIDE + insets.right };
  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: colours.page }]}>
      {isFocused && <StatusBar style={isAlarm || isDeep ? "light" : "dark"} />}
      <ScrollView
        ref={scroller}
        refreshControl={refreshControl}
        // Also for a sheet opened from here: otherwise the first touch only closes its keyboard.
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: colours.page }}
        contentContainerStyle={styles.grow}
      >
        <ColoursContext value={colours}>
          <View style={[sides, { paddingBottom: isAlarm || isDeep ? 24 : 16 }]}>
            <Header hasBack={isPage} />
            <View style={{ paddingTop: isAlarm ? 16 : 12 }}>{top}</View>
          </View>
        </ColoursContext>
        <View
          style={[
            sides,
            styles.rest,
            isDeep && styles.sheet,
            { paddingBottom: isPage ? 40 + insets.bottom : 12 + space },
          ]}
        >
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  grow: { flexGrow: 1 },
  rest: { flexGrow: 1, backgroundColor: PLAIN.page },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 26 },
});
