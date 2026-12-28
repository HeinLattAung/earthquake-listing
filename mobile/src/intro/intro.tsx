import { usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";
import { findHeadline } from "../../../src/core/headline.ts";
import { hasMessages, library } from "../alerts/phone.ts";
import { UNDERGROUND } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { useMapLayout } from "../now/map-layout.ts";
import { useSettings } from "../settings.tsx";
import { isStill } from "../still.ts";
import { OpeningContext } from "./opening.ts";

/** In milliseconds. */
const SHOCK = 900;
const FLIGHT = 1000;
/** The list may still be on its way. After this, the first screen says so itself. */
const PATIENCE = 4000;

/** As in the icon: the line is the ground, and below it hangs the earthquake. The splash screen shows the same dot. */
const DOT = 58;
const LINE = { above: 140, thick: 26 };
const RING = 380;
const SLICE = 6;

/** Someone who touched a notification wants that earthquake, and at once. */
function isWanted(pathname: string): boolean {
  if (pathname !== "/" || isStill()) return false;
  return !(hasMessages() && library().getLastNotificationResponse?.());
}

/** The app starts from its icon: a shock, the ground trembles, and the dot flies to the latest earthquake. */
export function WithIntro({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [isPlaying, setIsPlaying] = useState(() => isWanted(pathname));
  const [open] = useState(() => new Animated.Value(isPlaying ? 0 : 1, { useNativeDriver: true }));
  useEffect(() => {
    if (!isPlaying) SplashScreen.hide();
  }, [isPlaying]);
  return (
    <OpeningContext value={open}>
      {children}
      {isPlaying && <Intro open={open} onEnd={() => setIsPlaying(false)} />}
    </OpeningContext>
  );
}

function Intro({ open, onEnd }: { open: Animated.Value; onEnd: () => void }) {
  const { region, city } = useSettings();
  const { loaded, now } = useQuakes();
  const { width, height } = useWindowDimensions();
  const catalogue = loaded?.catalogue;
  const headline = useMemo(() => catalogue && findHeadline(catalogue, now), [catalogue, now]);
  const layout = useMapLayout(region, NONE, city);
  const [{ shock, ring, flight, gone }] = useState(() => ({
    shock: new Animated.Value(0, { useNativeDriver: true }),
    ring: new Animated.Value(0, { useNativeDriver: true }),
    flight: new Animated.Value(0, { useNativeDriver: true }),
    gone: new Animated.Value(0, { useNativeDriver: true }),
  }));
  const [stage, setStage] = useState<"shock" | "waiting" | "late">("shock");

  useEffect(() => {
    const linear = { toValue: 1, easing: Easing.linear, useNativeDriver: true };
    const shaking = Animated.timing(shock, { ...linear, duration: SHOCK });
    const rings = Animated.loop(Animated.timing(ring, { ...linear, duration: 1500 }));
    // The first frame looks like the splash screen. That goes only when this one is really drawn, so nothing flashes.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        SplashScreen.hide();
        shaking.start(({ finished }) => finished && setStage((now) => (now === "shock" ? "waiting" : now)));
        rings.start();
      });
    });
    const late = setTimeout(() => setStage("late"), PATIENCE);
    return () => {
      cancelAnimationFrame(frame);
      shaking.stop();
      rings.stop();
      clearTimeout(late);
    };
  }, [shock, ring]);

  const isAlarm = headline?.isStrong ?? false;
  const hasTarget = headline != null;
  const isEmpty = loaded !== null && !hasTarget;
  // After a strong earthquake there is no play, only the answer.
  const isCut = isAlarm || isEmpty || stage === "late";
  const canFly = stage === "waiting" && hasTarget && !isAlarm;
  useEffect(() => {
    if (!isCut && !canFly) return;
    const moving = isCut
      ? Animated.parallel([
          Animated.timing(gone, { toValue: 1, duration: 160, useNativeDriver: true }),
          Animated.timing(open, { toValue: 1, duration: 200, useNativeDriver: true }),
        ])
      : Animated.parallel([
          Animated.timing(flight, { toValue: 1, duration: FLIGHT, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(open, {
            toValue: 1,
            duration: FLIGHT,
            // It waits for the dot, but as one movement that the phone does alone.
            easing: (passed) => Easing.out(Easing.cubic)(Math.max(0, (passed - 0.4) / 0.6)),
            useNativeDriver: true,
          }),
        ]);
    moving.start(({ finished }) => finished && onEnd());
    return () => moving.stop();
    // The end is the same function in meaning, and a new one must not start the flight again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCut, canFly, flight, gone, open]);

  const centre = { x: width / 2, y: height / 2 };
  const target = headline ? layout.at(headline.quake) : centre;
  const size = headline ? layout.radius(headline.quake) : DOT;
  const eased = useMemo(() => curve(flight, 0, 0.8), [flight]);
  const ground = height / 2 - LINE.above;

  return (
    <Animated.View
      testID="intro"
      // Only a picture. A screen reader already reads the screen below.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { opacity: gone.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}
      onStartShouldSetResponder={() => true}
      onResponderRelease={() => {
        // A touch skips it.
        flight.stopAnimation();
        open.setValue(1);
        onEnd();
      }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: UNDERGROUND.page,
            opacity: flight.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [1, 1, 0, 0] }),
          },
        ]}
      />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { opacity: flight.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] }) },
        ]}
      >
        {[0, 0.16, 0.32].map((late) => (
          <Animated.View
            key={late}
            style={[
              styles.ring,
              {
                left: centre.x - RING,
                top: centre.y - RING,
                opacity: ring.interpolate({
                  inputRange: [0, late + 0.06, late + 0.07, late + 0.6, 1],
                  outputRange: [0, 0, 0.9, 0, 0],
                }),
                transform: [
                  {
                    scale: ring.interpolate({
                      inputRange: [0, late + 0.06, late + 0.6, 1],
                      outputRange: [DOT / RING, DOT / RING, 1, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        ))}
      </Animated.View>
      <Animated.View
        style={{
          transform: [
            { translateY: curve(flight, 0, 0.6).interpolate({ inputRange: [0, 1], outputRange: [0, -ground - 60] }) },
            // The line draws itself: the splash screen can only show the dot.
            { scaleX: shock.interpolate({ inputRange: [0, 0.22, 1], outputRange: [0, 1, 1] }) },
          ],
        }}
      >
        <Ground width={width} top={ground} shock={shock} />
      </Animated.View>
      <Animated.View
        style={[
          styles.dot,
          {
            left: centre.x - DOT,
            top: centre.y - DOT,
            // On the map the dot has the colour of its depth.
            opacity: flight.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateX: eased.interpolate({ inputRange: [0, 1], outputRange: [0, target.x - centre.x] }) },
              { translateY: eased.interpolate({ inputRange: [0, 1], outputRange: [0, target.y - centre.y] }) },
              { scale: eased.interpolate({ inputRange: [0, 1], outputRange: [1, size / DOT] }) },
              {
                scale: shock.interpolate({
                  inputRange: [0, 0.1, 0.2, 0.34, 1],
                  outputRange: [1, 0.86, 1.08, 1, 1],
                }),
              },
            ],
          },
        ]}
      />
    </Animated.View>
  );
}
const NONE: never[] = [];

/** Slow, fast, slow, between two moments of another value. */
function curve(value: Animated.Value, from: number, to: number) {
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  return value.interpolate({
    inputRange: [...steps.map((s) => from + s * (to - from)), ...(to < 1 ? [1] : [])],
    outputRange: [...steps.map((s) => Easing.inOut(Easing.cubic)(s)), ...(to < 1 ? [1] : [])],
  });
}

/** The line trembles in thin slices. Each has its whole way from the start, so nothing is computed while it moves. */
function Ground({ width, top, shock }: { width: number; top: number; shock: Animated.Value }) {
  const slices = useMemo(() => {
    const steps = Array.from({ length: 49 }, (_, i) => i / 48);
    return Array.from({ length: Math.ceil(width / SLICE) }, (_, i) => {
      const x = i * SLICE + SLICE / 2 - width / 2;
      const way = steps.map((s) => {
        const shake = Math.max(0, (s - 0.2) / 0.8);
        return 22 * (1 - shake) ** 1.6 * Math.sin(shake * 26) * Math.cos(x / 34) * Math.exp(-((x / 150) ** 2));
      });
      return { left: i * SLICE, move: shock.interpolate({ inputRange: steps, outputRange: way }) };
    });
  }, [width, shock]);
  return (
    <View>
      {slices.map(({ left, move }) => (
        <Animated.View key={left} style={[styles.slice, { left, top, transform: [{ translateY: move }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    width: 2 * RING,
    height: 2 * RING,
    borderRadius: RING,
    borderWidth: 5,
    borderColor: UNDERGROUND.shallow,
  },
  dot: {
    position: "absolute",
    width: 2 * DOT,
    height: 2 * DOT,
    borderRadius: DOT,
    backgroundColor: UNDERGROUND.shallow,
  },
  // A little wider, so that no gap shows between two.
  slice: { position: "absolute", width: SLICE + 0.6, height: LINE.thick, backgroundColor: UNDERGROUND.ink },
});
