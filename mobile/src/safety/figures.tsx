import type { ReactNode } from "react";
import Svg, { Circle, G, Path } from "react-native-svg";
import { PLAIN } from "../colours.ts";

const { ink, page, control } = PLAIN;
const Head = ({ x, y }: { x: number; y: number }) => <Circle cx={x} cy={y} r={13} fill={ink} stroke="none" />;
const Table = <Path d="M22 66H178M34 66V150M166 66V150" strokeWidth={7} />;

/** The text beside each picture says the same, so screen readers skip them. */
function Figure({ children }: { children: ReactNode }) {
  return (
    <Svg viewBox="0 50 200 106" width="100%" height="100%" aria-hidden>
      <G fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M6 151H194" strokeWidth={3} stroke={control} />
        {children}
      </G>
    </Svg>
  );
}

/** On hands and knees. */
export const Drop = () => (
  <Figure>
    <Head x={146} y={82} />
    <Path d="M126 96L70 100" strokeWidth={20} />
    <Path d="M125 98L130 145H140" strokeWidth={10} />
    <Path d="M69 102L72 145H42" strokeWidth={12} />
  </Figure>
);
/** Curled up under the table, arms over the neck. */
export const Cover = () => (
  <Figure>
    {Table}
    <Path d="M112 105Q88 88 74 124" strokeWidth={20} />
    <Head x={128} y={121} />
    <Path d="M75 126L100 144H62" strokeWidth={12} />
    <Path d="M110 104L132 98L143 114" strokeWidth={8} stroke={page} />
    <Path d="M110 104L132 98L143 114" strokeWidth={6} />
  </Figure>
);
/** One hand holds the leg of the table. */
export const Hold = () => (
  <Figure>
    {Table}
    <Path d="M108 105Q84 88 70 124" strokeWidth={20} />
    <Head x={122} y={120} />
    <Path d="M71 126L96 144H58" strokeWidth={12} />
    <Path d="M108 103L138 97L163 108" strokeWidth={8} />
    <Circle cx={165} cy={108} r={8} fill={ink} stroke={page} strokeWidth={3} />
  </Figure>
);
