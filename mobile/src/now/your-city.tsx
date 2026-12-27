import { View } from "react-native";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { Select } from "../parts/field.tsx";
import { Phrases } from "../parts/text.tsx";
import { useSettings } from "../settings.tsx";
import { appWords } from "../words.ts";

/** How far the earthquake was from the reader's city. The choice stays on this phone. */
export function YourCity({ quake }: { quake: Earthquake }) {
  const { t, region, city, setCity } = useSettings();
  // A smaller town was chosen on "Near me".
  const cities = city && !region.cities.includes(city) ? [city, ...region.cities] : region.cities;
  return (
    <View style={{ marginTop: 16, maxWidth: 420 }}>
      <Select
        label={t.common.yourCity}
        isInline
        text={city ? undefined : t.common.choose}
        options={[
          { value: null, label: appWords[t.lang].noCity },
          ...cities.map(({ name }) => ({ value: name, label: t.town(name) })),
        ]}
        value={city?.name ?? null}
        onChange={setCity}
      />
      <Phrases accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>
        {city ? t.describeDistance(quake, city) : t.common.seeHowFar}
      </Phrases>
    </View>
  );
}
