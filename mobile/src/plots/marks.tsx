import { type ReactNode, useEffect, useState } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Ellipse } from "react-native-svg";
import type { Placed } from "../../../src/features/plots/axis-layout.ts";
import { useColours } from "../colours.ts";
import { lasting } from "../still.ts";

type Box = { left: number; top: number; width: number; height: number };
type MovingProps = { box: Box; style?: StyleProp<ViewStyle>; children?: ReactNode };

/** Goes to its new place in 200 ms, so the eye can follow the selection. */
function Moving({ box: { left, top, width, height }, style, children }: MovingProps) {
  const [now] = useState(() => ({
    left: new Animated.Value(left),
    top: new Animated.Value(top),
    width: new Animated.Value(width),
    height: new Animated.Value(height),
  }));
  useEffect(() => {
    const next = { left, top, width, height };
    const moving = Animated.parallel(
      (Object.keys(next) as (keyof Box)[]).map((side) =>
        Animated.timing(now[side], { toValue: next[side], duration: lasting(200), useNativeDriver: false }),
      ),
    );
    moving.start();
    return () => moving.stop();
  }, [now, left, top, width, height]);
  return <Animated.View style={[{ position: "absolute" }, now, style]}>{children}</Animated.View>;
}

function Ring({ x, y, r }: { x: number; y: number; r: number }) {
  const { ink } = useColours();
  const side = 2 * r + 2;
  return (
    <Moving
      box={{ left: x - side / 2, top: y - side / 2, width: side, height: side }}
      style={{ borderWidth: 2, borderColor: ink, borderRadius: 999 }}
    />
  );
}

/** The same earthquake on the map and on the timeline. */
export function AxisMark({ mapX, timeX, y, timeY, r }: Placed) {
  const { ink } = useColours();
  const ring = r + 4;
  return (
    <>
      <Ring x={mapX} y={y} r={ring} />
      <Ring x={timeX} y={timeY} r={ring} />
      <Moving
        box={
          timeY === y
            ? { left: mapX + ring, top: y - 1, width: Math.max(0, timeX - mapX - 2 * ring), height: 2 }
            : { left: mapX - 1, top: y + ring, width: 2, height: Math.max(0, timeY - y - 2 * ring) }
        }
        style={{ backgroundColor: ink }}
      />
    </>
  );
}

type DepthMarkProps = { x: number; ground: number; y: number; r: number; isKnown: boolean };

/** The point on the ground, and a line down to the earthquake when its depth is known. */
export function DepthMark({ x, ground, y, r, isKnown }: DepthMarkProps) {
  const { ink } = useColours();
  return (
    <>
      <Moving box={{ left: x - 10, top: ground - 5, width: 20, height: 10 }}>
        <Svg width={20} height={10}>
          <Ellipse cx={10} cy={5} rx={9} ry={4} fill="none" stroke={ink} strokeWidth={2} />
        </Svg>
      </Moving>
      {isKnown && (
        <>
          <Moving
            box={{ left: x - 1, top: ground, width: 2, height: Math.max(0, y - ground - r - 4) }}
            style={{ backgroundColor: ink }}
          />
          <Ring x={x} y={y} r={r + 4} />
        </>
      )}
    </>
  );
}

/** One ring that grows and disappears, once, when an earthquake arrives while the app is open. */
export function Arrival({ mapX, timeX, y, timeY, r }: Placed) {
  const { ink } = useColours();
  const [passed] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(passed, { toValue: 1, duration: lasting(1200), useNativeDriver: true }).start();
  }, [passed]);
  const side = 2 * (r + 22);
  const places = [
    { x: mapX, y },
    { x: timeX, y: timeY },
  ];
  return places.map(({ x, y }) => (
    <Animated.View
      key={`${x} ${y}`}
      style={{
        position: "absolute",
        left: x - side / 2,
        top: y - side / 2,
        width: side,
        height: side,
        borderWidth: 2,
        borderColor: ink,
        borderRadius: side,
        opacity: passed.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ scale: passed.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }) }],
      }}
    />
  ));
}
