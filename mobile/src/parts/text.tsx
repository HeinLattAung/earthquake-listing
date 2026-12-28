import {
  type StyleProp,
  Text,
  type TextProps,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle,
} from "react-native";
import type { Lang } from "../../../src/words/langs.ts";
import { phrasesOf } from "../../../src/words/phrases.ts";
import { type Colours, useColours } from "../colours.ts";
import { useWords } from "../settings.tsx";

/**
 * Size and line height for each language. Burmese and Thai stack marks above and below their letters.
 * `most` is how far it grows when the reader sets larger letters. Normal text has no limit.
 */
const KINDS = {
  headlineStrong: { en: [52, 51], my: [40, 64], th: [40, 52], isStrong: true, most: 1.2 },
  headline: { en: [32, 34], my: [28, 45], th: [28, 40], isStrong: true, most: 1.5 },
  list: { en: [20, 26], my: [20, 34], th: [20, 30], isStrong: true, most: 1.8 },
  strong: { en: [16, 24], my: [16, 29], th: [16, 27], isStrong: true, most: Infinity },
  text: { en: [16, 24], my: [16, 29], th: [16, 27], isStrong: false, most: Infinity },
  leadStrong: { en: [18, 25], my: [18, 31], th: [18, 29], isStrong: false, most: Infinity },
  small: { en: [15, 22], my: [15, 27], th: [15, 25], isStrong: false, most: Infinity },
  smallStrong: { en: [15, 22], my: [15, 27], th: [15, 25], isStrong: true, most: Infinity },
  // The magnitude inside a ball, which grows as much.
  ball: { en: [15, 20], my: [15, 24], th: [15, 22], isStrong: true, most: 1.8 },
  // Beside dots and lines. The layouts leave 18 pixels for a line.
  plot: { en: [12, 16], my: [12, 19], th: [12, 18], isStrong: false, most: 1.2 },
  plotStrong: { en: [12, 16], my: [12, 19], th: [12, 18], isStrong: true, most: 1.2 },
  // Four of them share the width of a phone.
  bar: { en: [13, 18], my: [13, 21], th: [13, 20], isStrong: false, most: 1.25 },
  barStrong: { en: [13, 18], my: [13, 21], th: [13, 20], isStrong: true, most: 1.25 },
} as const;

export const FONTS = {
  en: { text: "Archivo", strong: "ArchivoStrong" },
  my: { text: "NotoSansMyanmar", strong: "NotoSansMyanmarStrong" },
  // It also has Latin letters, for numbers and for towns abroad.
  th: { text: "NotoSansThai", strong: "NotoSansThaiStrong" },
};

/** Android enlarges letters more than their lines, which cuts off Burmese letters. So the app enlarges both by itself. */
export const useScale = (kind: keyof typeof KINDS) => Math.min(useWindowDimensions().fontScale, KINDS[kind].most);

type WordsProps = TextProps & {
  kind?: keyof typeof KINDS;
  colour?: keyof Colours;
  /** For a word in the other language, such as the language switch. */
  lang?: Lang;
};

export function Words({ kind = "text", colour = "ink", lang, style, ...props }: WordsProps) {
  const t = useWords();
  const colours = useColours();
  const own = lang ?? t.lang;
  const {
    isStrong,
    [own]: [size, line],
  } = KINDS[kind];
  const scale = useScale(kind);
  const fontSize = size * scale;
  const look: TextStyle = {
    color: colours[colour],
    fontFamily: FONTS[own][isStrong ? "strong" : "text"],
    fontSize,
    lineHeight: line * scale,
    fontVariant: ["tabular-nums"],
    letterSpacing: own === "en" && kind.startsWith("headline") ? -0.015 * fontSize : 0,
  };
  return <Text allowFontScaling={false} accessibilityLanguage={own} {...props} style={[look, style]} />;
}

/** A Burmese or Thai line never breaks inside a word or a name, which phones do otherwise. `style` is only for space around the text. */
export function Phrases({ children, style, ...props }: Omit<WordsProps, "children"> & { children: string }) {
  const phrases = phrasesOf(children);
  const { accessibilityRole } = props;
  if (!phrases) {
    return (
      <Words {...props} style={style}>
        {children}
      </Words>
    );
  }
  return (
    // One sentence for a screen reader, not one for each piece.
    <View
      accessible
      accessibilityLabel={children}
      accessibilityRole={accessibilityRole}
      style={[wrapping, style as StyleProp<ViewStyle>]}
    >
      {phrases.map(({ text, hasSpace }, i) => (
        <Words key={i} {...props} accessibilityRole={undefined} style={{ maxWidth: "100%" }}>
          {hasSpace ? `${text} ` : text}
        </Words>
      ))}
    </View>
  );
}
const wrapping = { flexDirection: "row", flexWrap: "wrap" } as const;
