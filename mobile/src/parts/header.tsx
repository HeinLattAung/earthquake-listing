import { useRouter } from "expo-router";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import Globe from "lucide-react-native/icons/globe";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { LANG_NAMES, langsOf } from "../../../src/words/langs.ts";
import { useColours } from "../colours.ts";
import { CountryChoice } from "../countries/country-choice.tsx";
import { useSettings } from "../settings.tsx";
import { appWords } from "../words.ts";
import { Sheet } from "./sheet.tsx";
import { Words } from "./text.tsx";

/** The name or the way back, the choice of the country, and the switch to its other language. */
export function Header({ hasBack }: { hasBack: boolean }) {
  const { t, region, setLang } = useSettings();
  const other = langsOf(region.id).find((lang) => lang !== t.lang);
  return (
    <View style={styles.header}>
      <View style={styles.name}>
        {hasBack ? (
          <Back />
        ) : (
          <Words kind="strong" numberOfLines={1}>
            {t.site.name}
          </Words>
        )}
      </View>
      {/* A page of an earthquake belongs to one country. */}
      {!hasBack && <CountrySwitch />}
      {other && (
        <Pressable accessibilityRole="button" onPress={() => setLang(other)} hitSlop={8} style={styles.switch}>
          {({ pressed }) => (
            <Words lang={other} style={pressed && { textDecorationLine: "underline" }}>
              {LANG_NAMES[other]}
            </Words>
          )}
        </Pressable>
      )}
    </View>
  );
}

function CountrySwitch() {
  const { t, region } = useSettings();
  const { ink } = useColours();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.countries.search}: ${t.country}`}
        onPress={() => setIsOpen(true)}
        hitSlop={8}
        style={[styles.switch, styles.country]}
      >
        {({ pressed }) => (
          <>
            <Globe size={18} color={ink} />
            <Words style={pressed && { textDecorationLine: "underline" }}>{t.countries.search}</Words>
          </>
        )}
      </Pressable>
      <Sheet title={t.countries.search} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <CountryChoice
          chosen={region.id}
          onDone={() => {
            setIsOpen(false);
            // What was open belongs to the country before.
            router.navigate("/");
          }}
        />
      </Sheet>
    </>
  );
}

function Back() {
  const { t } = useSettings();
  const { ink } = useColours();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      // A shared link can open the page first. Then there is nothing to go back to.
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      hitSlop={8}
      style={styles.back}
    >
      {({ pressed }) => (
        <>
          <ChevronLeft size={22} color={ink} style={{ marginLeft: -6 }} />
          <Words kind="strong" style={pressed && { textDecorationLine: "underline" }}>
            {appWords[t.lang].back}
          </Words>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  name: { flex: 1 },
  back: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 4, minHeight: 44 },
  switch: { minHeight: 44, justifyContent: "center" },
  country: { flexDirection: "row", alignItems: "center", gap: 6 },
});
