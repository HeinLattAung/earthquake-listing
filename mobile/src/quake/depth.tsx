import { StyleSheet, View } from "react-native";
import { DEPTHS, type DepthKind } from "../../../src/core/depth.ts";
import { useColours } from "../colours.ts";
import { Words } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";

/** Always next to the depth in words: the colour alone says nothing to some readers. */
function DepthDot({ kind }: { kind: DepthKind }) {
  return <View style={[styles.dot, { backgroundColor: useColours()[kind] }]} />;
}

export function DepthLegend() {
  const { common } = useWords();
  return (
    <View style={{ marginTop: 12 }}>
      <Words kind="small">{common.depth}</Words>
      <View style={styles.legend}>
        {DEPTHS.map((kind) => (
          <View key={kind} style={styles.line} accessible accessibilityLabel={common.depths[kind]}>
            <DepthDot kind={kind} />
            <Words kind="small">{common.depths[kind]}</Words>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { width: 12, height: 12, borderRadius: 6 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 4, marginTop: 4 },
});
