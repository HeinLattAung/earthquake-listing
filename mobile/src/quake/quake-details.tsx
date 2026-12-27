import { StyleSheet, View } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { Button } from "../parts/button.tsx";
import { Phrases, useScale } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";
import { useOpen } from "./use-open.ts";

type QuakeDetailsProps = {
  quake: Earthquake;
  /** Used instead of the magnitude and place, which the headline already gives. */
  title?: string;
  city: City | null;
  /** Not on the page of the earthquake itself. */
  canOpen: boolean;
  onEarlier?: () => void;
  onLater?: () => void;
};

/** The selected earthquake of the pictures, in words. */
export function QuakeDetails({ quake, title, city, canOpen, onEarlier, onLater }: QuakeDetailsProps) {
  const t = useWords();
  const open = useOpen();
  const scale = useScale("text");
  return (
    <View style={{ marginTop: 12 }}>
      {/* The height fits most texts, so the buttons stay where they are. */}
      <View accessibilityLiveRegion="polite" style={{ minHeight: 132 * scale }}>
        <Phrases kind="list" accessibilityRole="header">
          {title ?? t.describeQuake(quake)}
        </Phrases>
        <Phrases colour="soft" style={{ marginTop: 6 }}>
          {t.describeDetails(quake, city)}
        </Phrases>
      </View>
      <View style={styles.buttons}>
        {canOpen && (
          <Button isLink onPress={() => open(quake)}>
            {t.common.open}
          </Button>
        )}
        <Button isOff={!onEarlier} onPress={onEarlier}>
          {t.common.earlier}
        </Button>
        <Button isOff={!onLater} onPress={onLater}>
          {t.common.later}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ buttons: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 } });
