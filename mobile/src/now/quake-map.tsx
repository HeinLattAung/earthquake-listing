import { memo } from "react";
import { Animated, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { nearestQuake } from "../../../src/features/plots/plot.ts";
import { useColours } from "../colours.ts";
import { useOpening } from "../intro/opening.ts";
import { Dots } from "../plots/dots.tsx";
import { Pulse, Ring } from "../plots/marks.tsx";
import { PlotLabel } from "../plots/plot.tsx";
import { useRegion, useWords } from "../settings.tsx";
import { appWords } from "../words.ts";
import type { MapLayout } from "./map-layout.ts";

type QuakeMapProps = {
  layout: MapLayout;
  marked: Earthquake | null;
  /** The earthquake the page is about. It keeps a thin ring while another one is selected. */
  own?: Earthquake;
  /** When it changes, the dots fade in. */
  view: string;
  fades: boolean;
  /** Without it the map is only a picture. */
  onSelect?: (quake: Earthquake) => void;
  /** What a screen reader says instead of the map of the country. */
  label?: string;
};

/** The country fills the top of the screen. Everything it shows is also in the table and the text. */
export function QuakeMap({ layout, marked, own: subject, view, fades, onSelect, label }: QuakeMapProps) {
  const t = useWords();
  const { ink } = useColours();
  const open = useOpening();
  const { size, dots, cities, circle } = layout;
  const mark = marked && { ...layout.at(marked), r: layout.radius(marked) + 5 };
  const yours = cities.find(({ isYours }) => isYours);
  // From the ring to the city, when there is something between them.
  const away = mark && yours ? Math.hypot(yours.x - mark.x, yours.y - mark.y) : 0;
  const share = mark && away > mark.r + 6 ? mark.r / away : null;
  return (
    <View
      accessible={onSelect !== undefined}
      accessibilityElementsHidden={!onSelect}
      importantForAccessibility={onSelect ? "yes" : "no-hide-descendants"}
      accessibilityRole="image"
      accessibilityLabel={label ?? appWords[t.lang].map(t.country)}
      style={size}
      // A finger that begins to scroll here still scrolls: the screen then takes over.
      onStartShouldSetResponder={() => onSelect !== undefined}
      onResponderRelease={({ nativeEvent: { locationX, locationY } }) => {
        const quake = nearestQuake(dots, locationX, locationY);
        if (quake) onSelect?.(quake);
      }}
    >
      {/* Not touchable, so that a touch is always measured from the corner of the map. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Land layout={layout} />
        {/* At the start they come out of the latest earthquake. */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: open,
              transformOrigin: mark ? [mark.x, mark.y, 0] : "center",
              transform: [{ scale: open.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
            },
          ]}
        >
          <Dots key={view} dots={dots} size={size} opacity={0.6} hasEdge fades={fades} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: open }]}>
          {mark && yours && share !== null && (
            <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
              <Line
                x1={mark.x + (yours.x - mark.x) * share}
                y1={mark.y + (yours.y - mark.y) * share}
                x2={yours.x}
                y2={yours.y}
                stroke={ink}
                strokeWidth={1.5}
              />
            </Svg>
          )}
          {cities.map(({ name, label: own, x, y, isYours, isLeft }) => (
            <View key={name}>
              <View
                style={[
                  styles.city,
                  isYours && styles.yours,
                  { left: x - (isYours ? 5 : 3), top: y - (isYours ? 5 : 3), backgroundColor: ink },
                ]}
              />
              <PlotLabel
                text={own ?? t.town(name)}
                x={isLeft ? x - 10 : x + 10}
                y={y + 4}
                anchor={isLeft ? "end" : "start"}
                isStrong={isYours}
                size={size}
              />
            </View>
          ))}
          {circle && (
            <PlotLabel
              text={t.page.km(circle.km)}
              x={circle.x}
              y={circle.y + circle.r + 4}
              anchor="middle"
              size={size}
            />
          )}
          {subject && subject.id !== marked?.id && (
            <View style={[styles.own, ringAround(layout, subject), { borderColor: ink }]} />
          )}
          {/* Last, so that no name covers the selection. */}
          {mark && marked && (
            <>
              <Pulse key={marked.id} x={mark.x} y={mark.y} r={mark.r} />
              <Ring {...mark} />
            </>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const ringAround = (layout: MapLayout, quake: Earthquake) => {
  const { x, y } = layout.at(quake);
  const r = layout.radius(quake) + 4;
  return { left: x - r, top: y - r, width: 2 * r, height: 2 * r };
};

/** Large outlines are drawn once, not again for every touch. */
const Land = memo(function Land({ layout: { size, land, drawn, circle } }: { layout: MapLayout }) {
  const { land: ground, page, ink } = useColours();
  const region = useRegion();
  const { left, right, top, bottom, fade } = drawn;
  // The svg only finds these as direct children.
  const edge = (first: 0 | 1) => [
    <Stop key={0} offset={0} stopColor={page} stopOpacity={first} />,
    <Stop key={1} offset={1} stopColor={page} stopOpacity={1 - first} />,
  ];
  return (
    <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
      {region.around && (
        <>
          <Defs>
            <LinearGradient id="before">{edge(1)}</LinearGradient>
            <LinearGradient id="after">{edge(0)}</LinearGradient>
            <LinearGradient id="above" x1={0} y1={0} x2={0} y2={1}>
              {edge(1)}
            </LinearGradient>
            <LinearGradient id="below" x1={0} y1={0} x2={0} y2={1}>
              {edge(0)}
            </LinearGradient>
          </Defs>
          <Path d={region.around} transform={land} fill={ground} fillOpacity={0.4} />
          {/* The drawing of the neighbours stops somewhere. The edge fades, so it does not look like a coast. */}
          <G fill={page}>
            <Rect x={0} y={0} width={Math.max(0, left - fade)} height={size.height} />
            <Rect x={right + fade} y={0} width={Math.max(0, size.width - right - fade)} height={size.height} />
            <Rect x={0} y={0} width={size.width} height={Math.max(0, top - fade)} />
            <Rect x={0} y={bottom + fade} width={size.width} height={Math.max(0, size.height - bottom - fade)} />
          </G>
          <Rect x={left - fade} y={0} width={fade} height={size.height} fill="url(#before)" />
          <Rect x={right} y={0} width={fade} height={size.height} fill="url(#after)" />
          <Rect x={0} y={top - fade} width={size.width} height={fade} fill="url(#above)" />
          <Rect x={0} y={bottom} width={size.width} height={fade} fill="url(#below)" />
        </>
      )}
      <Path d={region.land} transform={land} fill={ground} />
      {circle && (
        <>
          {/* Outside the circle it is darker, because nothing is listed there. */}
          <Path
            d={`M0 0H${size.width}V${size.height}H0ZM${circle.x - circle.r} ${circle.y}a${circle.r} ${circle.r} 0 1 0 ${2 * circle.r} 0a${circle.r} ${circle.r} 0 1 0 ${-2 * circle.r} 0Z`}
            fill={page}
            fillOpacity={0.55}
            fillRule="evenodd"
          />
          <Circle cx={circle.x} cy={circle.y} r={circle.r} fill="none" stroke={ink} strokeWidth={1.5} />
        </>
      )}
    </Svg>
  );
});

const styles = StyleSheet.create({
  city: { position: "absolute", width: 6, height: 6 },
  yours: { width: 10, height: 10 },
  own: { position: "absolute", borderWidth: 1, borderRadius: 999 },
});
