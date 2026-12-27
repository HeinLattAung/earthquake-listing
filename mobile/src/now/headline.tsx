import { View } from "react-native";
import type { Headline as HeadlineData } from "../../../src/core/headline.ts";
import { Phrases } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";

type HeadlineProps = { headline: HeadlineData; now: number; note: string | null };

export function Headline({ headline: { quake, isStrong, since }, now, note }: HeadlineProps) {
  const t = useWords();
  return (
    <View accessibilityLiveRegion="polite">
      <Phrases kind={isStrong ? "headlineStrong" : "headline"} accessibilityRole="header">
        {t.describeQuake(quake)}
      </Phrases>
      <Phrases kind={isStrong ? "leadStrong" : "text"} colour="soft" style={{ marginTop: 14 }}>
        {isStrong ? t.now.strong(quake, since, now) : t.now.latest(quake.time, now)}
      </Phrases>
      {note && (
        <Phrases kind="small" colour="soft" style={{ marginTop: 6 }}>
          {note}
        </Phrases>
      )}
    </View>
  );
}
