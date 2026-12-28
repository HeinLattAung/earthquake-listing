import { createContext, type ReactNode, useContext } from "react";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useColours } from "../colours.ts";

/** Svg drawings do not all pass on the colours of the screen, so the figure gives them to its parts. */
const LookContext = createContext({ body: "", edge: "" });

const Head = ({ x, y }: { x: number; y: number }) => (
  <Circle cx={x} cy={y} r={13} fill={useContext(LookContext).body} stroke="none" />
);
const Table = ({ colour }: { colour: string }) => (
  <Path d="M22 66H178M34 66V150M166 66V150" strokeWidth={7} stroke={colour} />
);

/** The person is yellow, like the dot of the app, and the table white. The text beside each picture says the same, so screen readers skip them. */
function Figure({ hasTable = false, children }: { hasTable?: boolean; children: ReactNode }) {
  const { shallow, ink, page, control } = useColours();
  return (
    <Svg viewBox="0 50 200 106" width="100%" height="100%" aria-hidden>
      <LookContext value={{ body: shallow, edge: page }}>
        <G fill="none" stroke={shallow} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 151H194" strokeWidth={3} stroke={control} />
          {hasTable && <Table colour={ink} />}
          {children}
        </G>
      </LookContext>
    </Svg>
  );
}
/** An arm in front of the body needs an edge, or nobody sees it. */
const Arm = ({ d }: { d: string }) => (
  <>
    <Path d={d} strokeWidth={11} stroke={useContext(LookContext).edge} />
    <Path d={d} strokeWidth={6} />
  </>
);
const Hand = ({ x, y }: { x: number; y: number }) => {
  const { body, edge } = useContext(LookContext);
  return <Circle cx={x} cy={y} r={8} fill={body} stroke={edge} strokeWidth={3} />;
};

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
  <Figure hasTable>
    <Path d="M112 105Q88 88 74 124" strokeWidth={20} />
    <Head x={128} y={121} />
    <Path d="M75 126L100 144H62" strokeWidth={12} />
    <Arm d="M110 104L132 98L143 114" />
  </Figure>
);
/** One hand holds the leg of the table. */
export const Hold = () => (
  <Figure hasTable>
    <Path d="M108 105Q84 88 70 124" strokeWidth={20} />
    <Head x={122} y={120} />
    <Path d="M71 126L96 144H58" strokeWidth={12} />
    <Path d="M108 103L138 97L163 108" strokeWidth={8} />
    <Hand x={165} y={108} />
  </Figure>
);
