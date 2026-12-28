import { type ComponentRef, type Ref, useRef } from "react";
import { Linking, StyleSheet, useWindowDimensions, View } from "react-native";
import { englishSafety, safety, SAFETY_IS_MISSING, SAFETY_SOURCES } from "../../../src/words/safety.ts";
import { PLAIN } from "../colours.ts";
import { Button } from "../parts/button.tsx";
import { IconRow } from "../parts/icon-row.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen, type ScrollRef } from "../parts/screen.tsx";
import { Phrases } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";
import { lasting } from "../still.ts";
import { Cover, Drop, Hold } from "./figures.tsx";
import { ICONS } from "./icons.ts";

const FIGURES = [Drop, Cover, Hold];
const visit = (url: string) => void Linking.openURL(url).catch(() => {});

/** Someone may open this while the ground is moving, so that comes first. It needs no connection. */
export function SafetyScreen() {
  const own = useWords().lang;
  const words = safety[own] ?? englishSafety;
  const lang = safety[own] ? own : "en";
  // The message about that needs room, and all three pictures must still be seen at once.
  const isBorrowed = lang !== own;
  const missing = SAFETY_IS_MISSING[own];
  const isLarge = useWindowDimensions().fontScale > 1.3;
  const scroller = useRef<ScrollRef>(null);
  const after = useRef<ComponentRef<typeof View>>(null);
  const before = useRef<ComponentRef<typeof View>>(null);
  const targets = { after, before };

  function jump(name: keyof typeof targets) {
    const page = scroller.current?.getInnerViewRef();
    if (!page) return;
    targets[name].current?.measureLayout(page, (_, y) => scroller.current?.scrollTo({ y, animated: lasting(1) > 0 }));
  }
  const part = (name: keyof typeof words.parts, target?: Ref<ComponentRef<typeof View>>) => (
    // Android would leave out a view that draws nothing, and then there is nothing to measure.
    <View ref={target} collapsable={false} style={styles.part}>
      <Phrases kind="headline" lang={lang} accessibilityRole="header">
        {words.parts[name].title}
      </Phrases>
      <View style={{ marginTop: 12 }}>
        {words.parts[name].advice.map(({ title, text }, i) => (
          // On the coast there are only minutes, so that one stands out.
          <IconRow key={title} title={title} lang={lang} icon={ICONS[name][i]!} isUrgent={name === "after" && i === 0}>
            {text}
          </IconRow>
        ))}
      </View>
    </View>
  );

  const jumps = (
    <View style={styles.jump}>
      {(["after", "before"] as const).map((name) => (
        <Button key={name} kind="outline" lang={lang} style={styles.pill} onPress={() => jump(name)}>
          {words.parts[name].title}
        </Button>
      ))}
    </View>
  );

  return (
    <Screen
      isDeep
      scroller={scroller}
      top={
        <>
          {isBorrowed && missing && (
            <View style={{ marginBottom: 20 }}>
              <Notice title={missing.title}>{missing.text}</Notice>
              {missing.link && (
                <Button isLink style={{ marginTop: 4 }} onPress={() => visit(missing.link!.url)}>
                  {missing.link.name}
                </Button>
              )}
            </View>
          )}
          {!isBorrowed && jumps}
          <Phrases kind="headlineStrong" lang={lang} accessibilityRole="header">
            {words.title}
          </Phrases>
          <View style={{ gap: 18, marginVertical: 20 }}>
            {words.steps.map(({ title, text }, i) => {
              const Figure = FIGURES[i]!;
              return (
                <View key={title} style={isLarge ? { gap: 8 } : styles.step}>
                  <View style={styles.figure}>
                    <Figure />
                  </View>
                  <View style={!isLarge && { flex: 1 }}>
                    <Phrases kind="list" lang={lang}>
                      {title}
                    </Phrases>
                    <Phrases kind="leadStrong" lang={lang}>
                      {text}
                    </Phrases>
                  </View>
                </View>
              );
            })}
          </View>
          <Phrases kind="leadStrong" lang={lang}>
            {words.lead}
          </Phrases>
          {isBorrowed && <View style={{ marginTop: 20 }}>{jumps}</View>}
        </>
      }
    >
      <View style={styles.exception}>
        <Phrases kind="list" lang={lang}>
          {words.exception.title}
        </Phrases>
        <Phrases kind="leadStrong" lang={lang} style={{ marginTop: 6 }}>
          {words.exception.text}
        </Phrases>
      </View>

      {part("places")}
      {part("after", after)}
      {part("before", before)}

      <View style={styles.part}>
        <Phrases kind="list" lang={lang} accessibilityRole="header">
          {words.sources.title}
        </Phrases>
        <Phrases lang={lang} colour="soft" style={{ marginTop: 8 }}>
          {words.sources.text}
        </Phrases>
        <View style={{ marginVertical: 8, alignItems: "flex-start" }}>
          {SAFETY_SOURCES.map(({ name, url }) => (
            <Button key={url} isLink onPress={() => visit(url)}>
              {name}
            </Button>
          ))}
        </View>
        <Phrases lang={lang} colour="soft">
          {words.offline}
        </Phrases>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  jump: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 16 },
  step: { flexDirection: "row", alignItems: "center", gap: 16 },
  figure: { width: 128, aspectRatio: 200 / 106 },
  exception: { padding: 16, borderRadius: 16, backgroundColor: PLAIN.selected },
  part: { paddingTop: 40 },
});
