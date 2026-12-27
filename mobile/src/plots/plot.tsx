import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg from "react-native-svg";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { type Dot, type Label, nearestQuake, type Size } from "../../../src/features/plots/plot.ts";
import { useColours } from "../colours.ts";
import { SIDE } from "../parts/screen.tsx";
import { useScale, Words } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";
import { Dots } from "./dots.tsx";

/** Plots go from one side of the screen to the other, so their size is known before anything is drawn. */
export function usePlotWidth(): number {
  const { left, right } = useSafeAreaInsets();
  return useWindowDimensions().width - left - right - 2 * SIDE;
}

type PlotProps = {
  /** What a screen reader says instead of the picture. */
  label: string;
  size: Size;
  dots: readonly Dot[];
  opacity: number;
  hasEdge?: boolean;
  /** When it changes, the dots fade in. */
  view: string;
  fades: boolean;
  /** Below everything: a picture of its own. */
  under?: ReactNode;
  /** Below the dots: parts of an svg. */
  ground: ReactNode;
  /** Above the dots. */
  children: ReactNode;
  onSelect: (quake: Earthquake) => void;
};

/** Everything it shows is also in the lists and the text. */
export function Plot({ label, size, dots, view, under, ground, children, onSelect, ...look }: PlotProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={size}
      // A finger that begins to scroll here still scrolls: the screen then takes over.
      onStartShouldSetResponder={() => true}
      onResponderRelease={({ nativeEvent: { locationX, locationY } }) => {
        const quake = nearestQuake(dots, locationX, locationY);
        if (quake) onSelect(quake);
      }}
    >
      {/* Not touchable, so that a touch is always measured from the corner of the plot. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {under}
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
          {ground}
        </Svg>
        <Dots key={view} dots={dots} size={size} {...look} />
        {children}
      </View>
    </View>
  );
}

type PlotLabelProps = Omit<Label, "isYourCity"> & {
  isStrong?: boolean;
  isSoft?: boolean;
  /** Which part of the text is at `x`. */
  anchor: "start" | "middle" | "end";
  size: Size;
};

/** Text of the phone, not of the svg: only that draws Burmese correctly. `y` is the line it stands on, as in svg. */
export function PlotLabel({ text, x, y, isStrong, isSoft, anchor, size }: PlotLabelProps) {
  const { lang } = useWords();
  const { page } = useColours();
  const scale = useScale("plot");
  const above = { en: 13, my: 16, th: 14 }[lang] * scale;
  const place =
    anchor === "start"
      ? { left: x - 2 }
      : anchor === "end"
        ? { right: size.width - x - 2 }
        : { left: x - 80, width: 160, alignItems: "center" as const };
  return (
    <View style={[{ position: "absolute", top: y - above }, place]}>
      <Words
        kind={isStrong ? "plotStrong" : "plot"}
        colour={isSoft ? "soft" : "ink"}
        numberOfLines={1}
        // Keeps the text readable on top of dots.
        style={!isSoft && { backgroundColor: `${page}a0`, borderRadius: 3, paddingHorizontal: 2 }}
      >
        {text}
      </Words>
    </View>
  );
}
