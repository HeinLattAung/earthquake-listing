import { StyleSheet, View } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { PLAIN } from "../colours.ts";
import { Phrases, Words } from "../parts/text.tsx";
import { QuakeRow, rowStyles } from "../quake/quake-row.tsx";
import { useWords } from "../settings.tsx";

type QuakeListProps = { title: string; quakes: readonly Earthquake[]; city: City | null };

export function QuakeList({ title, quakes, city }: QuakeListProps) {
  return (
    <View style={styles.list}>
      <View style={styles.title}>
        <Phrases kind="list" accessibilityRole="header">
          {title}
        </Phrases>
      </View>
      {quakes.map((quake) => (
        <Row key={quake.id} quake={quake} city={city} />
      ))}
    </View>
  );
}

function Row({ quake, city }: { quake: Earthquake; city: City | null }) {
  const t = useWords();
  const note = t.describeNote(quake, city);
  const day = t.formatDay(quake.time);
  return (
    <QuakeRow quake={quake} details={[note, day]} side={<Words colour="soft">{day}</Words>}>
      {note !== "" && (
        <Phrases kind="small" colour="soft">
          {note}
        </Phrases>
      )}
    </QuakeRow>
  );
}

/** As high as real rows, so nothing jumps when they arrive. */
export function QuakeListLoading({ title }: { title: string }) {
  return (
    <View style={styles.list}>
      <Words kind="list" style={styles.title}>
        {title}
      </Words>
      {Array.from({ length: 6 }, (_, i) => (
        <View key={i} style={[rowStyles.row, { alignItems: "center", height: 47 }]}>
          <View style={[styles.waiting, { width: 28 }]} />
          <View style={[styles.waiting, { flex: 1 }]} />
          <View style={[styles.waiting, { width: 80 }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: 32 },
  title: { marginBottom: 8 },
  waiting: { height: 14, borderRadius: 4, backgroundColor: PLAIN.line },
});
