import * as SplashScreen from "expo-splash-screen";
import { type ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { PLAIN } from "../colours.ts";
import { Notice } from "../parts/notice.tsx";
import { Phrases } from "../parts/text.tsx";
import { useSettings } from "../settings.tsx";
import { appWords } from "../words.ts";
import { CountryChoice } from "./country-choice.tsx";

/** A country that is on the phone opens sooner than this, and then nothing flashes. */
const QUIET_FOR = 600;

/** Only the first time, or when the files of the app were deleted. Later the app opens with its country. */
function StartScreen() {
  const { t, start: state } = useSettings();
  const own = appWords[t.lang];
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), QUIET_FOR);
    return () => clearTimeout(timer);
  }, []);
  const isQuiet = state === "loading" && !isSlow;
  useEffect(() => {
    if (!isQuiet) SplashScreen.hide();
  }, [isQuiet]);
  if (isQuiet) return null;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <View style={styles.top}>
          <Phrases kind="headline" accessibilityRole="header">
            {state === "loading" ? own.starting : own.chooseCountry}
          </Phrases>
          {state === "loading" ? (
            <ActivityIndicator size={24} color={PLAIN.ink} style={styles.waiting} />
          ) : (
            <Phrases colour="soft" style={{ marginTop: 12 }}>
              {own.chooseCountryText}
            </Phrases>
          )}
          {state === "failed" && <Notice title={own.noCountry}>{t.common.checkConnection}</Notice>}
        </View>
        {state !== "loading" && <CountryChoice chosen={null} />}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** The app, as soon as it has a country. */
export const WithCountry = ({ children }: { children: ReactNode }) =>
  useSettings().start === null ? children : <StartScreen />;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PLAIN.page },
  top: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 20 },
  waiting: { alignSelf: "flex-start", marginTop: 20 },
});
