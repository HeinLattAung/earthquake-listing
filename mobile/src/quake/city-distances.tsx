import { StyleSheet, View } from "react-native";
import { citiesNear, type City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { distanceKm } from "../../../src/core/geo.ts";
import { PLAIN } from "../colours.ts";
import { Phrases, Words } from "../parts/text.tsx";
import { useRegion, useWords } from "../settings.tsx";

const ROWS = 6;

/** The nearest large cities, and always the reader's own town. */
export function CityDistances({ quake, city: yours }: { quake: Earthquake; city: City | null }) {
  const t = useWords();
  const region = useRegion();
  const near = citiesNear(region, quake);
  const cities = yours && !near.includes(yours) ? [...near, yours] : near;
  const sorted = cities.map((city) => ({ city, km: distanceKm(city, quake) })).sort((a, b) => a.km - b.km);
  const shown = sorted.slice(0, ROWS);
  if (yours && !shown.some(({ city }) => city === yours)) shown[ROWS - 1] = sorted.find(({ city }) => city === yours)!;

  return (
    <View style={{ marginTop: 32 }}>
      <Phrases kind="list" accessibilityRole="header" style={{ marginBottom: 8 }}>
        {t.page.distances}
      </Phrases>
      {shown.map(({ city, km }) => {
        const name = city === yours ? `${t.town(city.name)} ${t.page.isYourCity}` : t.town(city.name);
        const kind = city === yours ? "strong" : "text";
        return (
          <View key={city.name} accessible accessibilityLabel={`${name}, ${t.page.km(km)}`} style={styles.row}>
            <Words kind={kind} style={{ flex: 1 }}>
              {name}
            </Words>
            <Words kind={kind}>{t.page.km(km)}</Words>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: PLAIN.line },
});
