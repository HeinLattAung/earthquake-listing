import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import { countByDecade } from "../../../src/core/filters.ts";
import { PLAIN, UNDERGROUND } from "../colours.ts";
import { Phrases, useScale, Words } from "../parts/text.tsx";
import { useRegion, useWords } from "../settings.tsx";

/** Two counts side by side: the list grows, the strong earthquakes do not. */
export function Decades({ catalogue, thisYear }: { catalogue: Catalogue; thisYear: number }) {
  const { history, number } = useWords();
  const region = useRegion();
  const decades = useMemo(() => countByDecade(catalogue, thisYear, region), [catalogue, thisYear, region]);
  const scale = useScale("small");
  const first = { width: 98 * Math.min(scale, 1.3) };
  const most = {
    all: Math.max(...decades.map(({ all }) => all)),
    strong: Math.max(...decades.map(({ strong }) => strong)),
  };
  return (
    <View style={{ marginTop: 48 }}>
      <Phrases kind="headline" accessibilityRole="header">
        {history.grew}
      </Phrases>
      {history.grewText.map((text) => (
        <Phrases key={text} colour="soft" style={{ marginTop: 10 }}>
          {text}
        </Phrases>
      ))}
      <Phrases kind="small" colour="soft" style={{ marginTop: 10, marginBottom: 16 }}>
        {history.ownScale}
      </Phrases>
      <View style={styles.titles}>
        <View style={first}>
          <Phrases kind="strong">{history.decade}</Phrases>
        </View>
        <View style={styles.column}>
          <Phrases kind="strong">{history.allListed}</Phrases>
        </View>
        <View style={styles.column}>
          <Phrases kind="strong">{history.strongOnes}</Phrases>
        </View>
      </View>
      {decades.map(({ from, all, strong }, i) => {
        const name = history.decadeOf(from, i === decades.length - 1);
        return (
          <View
            key={from}
            accessible
            accessibilityLabel={`${name}. ${history.allListed}: ${number(all)}. ${history.strongOnes}: ${number(strong)}`}
            style={styles.row}
          >
            <View style={first}>
              {/* Two years break after the dash, never inside a year. */}
              <Words kind="small" colour="soft">
                {name.replace(/[–-]/, "$&\u200b")}
              </Words>
            </View>
            <Bar share={all / most.all} count={number(all)} />
            <Bar share={strong / most.strong} count={number(strong)} />
          </View>
        );
      })}
    </View>
  );
}

function Bar({ share, count }: { share: number; count: string }) {
  const scale = useScale("small");
  return (
    <View style={[styles.column, styles.bar]}>
      {/* Every number has the same room, so every bar has the same scale. */}
      <View style={{ flex: 1 }}>
        <View
          style={{
            width: `${100 * share}%`,
            minWidth: 1,
            height: 12,
            borderRadius: 6,
            backgroundColor: UNDERGROUND.page,
          }}
        />
      </View>
      <Words kind="small" style={{ width: 38 * scale, textAlign: "right" }}>
        {count}
      </Words>
    </View>
  );
}

const styles = StyleSheet.create({
  titles: { flexDirection: "row", alignItems: "flex-end", gap: 12, paddingBottom: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: PLAIN.line,
  },
  column: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8 },
});
