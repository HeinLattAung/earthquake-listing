import { memo, useEffect, useMemo, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Dot, Size } from "../../../src/features/plots/plot.ts";
import { PLAIN, useColours } from "../colours.ts";
import { lasting } from "../still.ts";

const NAMES = { shallow: "shallow", middle: "middle", deep: "deep", unknown: "soft" } as const satisfies Record<
  Dot["kind"],
  keyof typeof PLAIN
>;
const IN_A_ROW = 1000;
const LAYERS = 4;

/**
 * "Since 1900" has more than 6,000 dots, too many for one element each. Dots of one colour share a path.
 * Inside one path, dots that cover each other do not become darker. So neighbours in the list go into
 * different paths, and large dots still come before small ones.
 */
export function pathsOf(dots: readonly Dot[]): { kind: Dot["kind"]; d: string }[] {
  const paths = new Map<string, { kind: Dot["kind"]; d: string }>();
  dots.forEach(({ x, y, r, kind }, i) => {
    const key = `${Math.floor(i / IN_A_ROW)} ${i % LAYERS} ${kind}`;
    let path = paths.get(key);
    if (!path) paths.set(key, (path = { kind, d: "" }));
    const [radius, across] = [r.toFixed(1), (2 * r).toFixed(1)];
    path.d += `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${radius} ${radius} 0 1 0 ${across} 0a${radius} ${radius} 0 1 0 -${across} 0`;
  });
  return [...paths.values()];
}

type DotsProps = { dots: readonly Dot[]; size: Size; opacity: number; hasEdge?: boolean; fades: boolean };

export const Dots = memo(function Dots({ dots, size, opacity, hasEdge = false, fades }: DotsProps) {
  const colours = useColours();
  const paths = useMemo(() => pathsOf(dots), [dots]);
  const [shown] = useState(() => new Animated.Value(fades ? 0 : 1));
  useEffect(() => {
    Animated.timing(shown, { toValue: 1, duration: lasting(200), useNativeDriver: true }).start();
  }, [shown]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: shown }]}>
      <Svg width={size.width} height={size.height}>
        {paths.map(({ kind, d }, i) => (
          <Path
            key={i}
            d={d}
            fill={colours[NAMES[kind]]}
            fillOpacity={opacity}
            stroke={hasEdge ? colours[NAMES[kind]] : undefined}
            strokeWidth={0.75}
          />
        ))}
      </Svg>
    </Animated.View>
  );
});
