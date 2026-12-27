import { useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";
import { findCountries } from "../../../src/core/find-countries.ts";
import type { RegionId } from "../../../src/core/region.ts";
import { PLAIN } from "../colours.ts";
import { SearchInput } from "../parts/field.tsx";
import { Notice } from "../parts/notice.tsx";
import { Option } from "../parts/sheet.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { useSettings } from "../settings.tsx";
import { appWords } from "../words.ts";
import { COUNTRIES } from "./guess-country.ts";

/** All countries with a search. One that was not opened before is loaded first, and that needs a connection. */
export function CountryChoice({ chosen, onDone }: { chosen: RegionId | null; onDone?: () => void }) {
  const { t, setCountry } = useSettings();
  const own = appWords[t.lang];
  const [text, setText] = useState("");
  const [status, setStatus] = useState<{ name: string; hasFailed: boolean } | null>(null);
  const found = findCountries(COUNTRIES, text);
  const isWaiting = status !== null && !status.hasFailed;

  async function choose(id: RegionId, name: string) {
    if (isWaiting) return;
    setStatus({ name, hasFailed: false });
    try {
      await setCountry(id);
      onDone?.();
    } catch {
      setStatus({ name, hasFailed: true });
    }
  }
  return (
    <>
      <SearchInput
        label={t.countries.search}
        placeholder={t.countries.example}
        value={text}
        onChange={setText}
        onSubmit={() => text.trim() && found[0] && void choose(found[0].id, found[0].name)}
      />
      {status && (
        <View accessibilityLiveRegion="polite" style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          {isWaiting ? (
            <View style={{ flexDirection: "row", gap: 12, minHeight: 32, alignItems: "center" }}>
              <ActivityIndicator size={18} color={PLAIN.ink} />
              <Words style={{ flex: 1 }}>{own.loadingCountry(status.name)}</Words>
            </View>
          ) : (
            <Notice title={own.countryFailed(status.name)}>{t.common.checkConnection}</Notice>
          )}
        </View>
      )}
      {/* The first touch chooses, also while the keyboard is open. */}
      <FlatList
        data={found}
        keyExtractor={({ id }) => id}
        renderItem={({ item: { id, name } }) => (
          <Option isChosen={id === chosen} onPress={() => void choose(id, name)}>
            {name}
          </Option>
        )}
        ListEmptyComponent={
          <Phrases accessibilityLiveRegion="polite" colour="soft" style={{ padding: 16 }}>
            {`${t.countries.none}. ${t.countries.noneText}`}
          </Phrases>
        }
        initialNumToRender={16}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={t.countries.title}
      />
    </>
  );
}
