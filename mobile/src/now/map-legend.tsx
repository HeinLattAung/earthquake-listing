import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { ColoursContext, SEA } from "../colours.ts";
import { DepthLegend } from "../quake/depth.tsx";

export const LEGEND_SIDE = 16;

/** On the colour of the map, because it explains the map and the table. Another picture with these colours can stand above. */
export const MapLegend = ({ children }: { children?: ReactNode }) => (
  <ColoursContext value={SEA}>
    <View style={styles.legend}>
      {children}
      <DepthLegend />
    </View>
  </ColoursContext>
);

const styles = StyleSheet.create({
  legend: {
    marginTop: 16,
    borderRadius: 16,
    paddingHorizontal: LEGEND_SIDE,
    paddingBottom: 12,
    backgroundColor: SEA.page,
  },
});
