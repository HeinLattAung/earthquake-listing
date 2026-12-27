import "../setup.ts";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { LogBox } from "react-native";
import { MessageTaps } from "../alerts/message-taps.tsx";
import { AlertsProvider } from "../alerts/use-alerts.tsx";
import { WithCountry } from "../countries/start-screen.tsx";
import { QuakesProvider } from "../data/use-quakes.tsx";
import { SettingsProvider } from "../settings.tsx";

void SplashScreen.preventAutoHideAsync();
// The screen itself says when USGS cannot be reached.
LogBox.ignoreLogs(["Showing earlier earthquakes"]);

export default function Layout() {
  const [hasFonts, error] = useFonts({
    Archivo: require("../../assets/fonts/archivo-latin-400.ttf"),
    ArchivoStrong: require("../../assets/fonts/archivo-latin-600.ttf"),
    NotoSansMyanmar: require("../../assets/fonts/noto-sans-myanmar-400.ttf"),
    NotoSansMyanmarStrong: require("../../assets/fonts/noto-sans-myanmar-600.ttf"),
    NotoSansThai: require("../../assets/fonts/noto-sans-thai-400.ttf"),
    NotoSansThaiStrong: require("../../assets/fonts/noto-sans-thai-600.ttf"),
  });
  // Without our letters the phone uses its own. That is better than no app.
  const isReady = hasFonts || error !== null;
  useEffect(() => {
    if (isReady) SplashScreen.hide();
  }, [isReady]);
  if (!isReady) return null;

  return (
    <SettingsProvider>
      <WithCountry>
        <QuakesProvider>
          <AlertsProvider>
            <Stack screenOptions={{ headerShown: false }} />
            {/* After the pages, which must be there first. */}
            <MessageTaps />
          </AlertsProvider>
        </QuakesProvider>
      </WithCountry>
    </SettingsProvider>
  );
}
