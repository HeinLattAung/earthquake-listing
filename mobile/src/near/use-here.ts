import {
  Accuracy,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  getProviderStatusAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";
import { useRef, useState } from "react";
import type { Point } from "../../../src/core/earthquake.ts";

type Here =
  | { status: "unused" | "waiting" | "failed" }
  /** `rough` is how far off it can be, in kilometres. */
  | { status: "found"; point: Point; rough: number };

const PATIENCE = 20_000;
const FRESH_FOR = 300_000;

const wait = (time: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), time));

/** A town is close enough, so Wi-Fi and phone masts will do. Where those are switched off, only satellites are left. */
async function locateNow() {
  const { networkAvailable } = await getProviderStatusAsync();
  return getCurrentPositionAsync({
    accuracy: networkAvailable === false ? Accuracy.High : Accuracy.Low,
    // Otherwise Android first asks people to share location data with Google.
    mayShowUserSettingsDialog: false,
  });
}

async function ask(): Promise<Here> {
  const { granted } = await requestForegroundPermissionsAsync();
  if (!granted) return { status: "failed" };
  const recent = await getLastKnownPositionAsync({ maxAge: FRESH_FOR });
  const position = recent ?? (await Promise.race([locateNow(), wait(PATIENCE)]));
  if (!position) return { status: "failed" };
  const { latitude, longitude, accuracy } = position.coords;
  return { status: "found", point: { latitude, longitude }, rough: (accuracy ?? 0) / 1000 };
}

/** Asks only when the reader presses the button. The location stays in the memory of the app. */
export function useHere() {
  const [here, setHere] = useState<Here>({ status: "unused" });
  /** A town that was chosen while waiting counts more than a late answer. */
  const latest = useRef(0);

  function locate() {
    const own = ++latest.current;
    setHere({ status: "waiting" });
    ask()
      .catch((): Here => ({ status: "failed" }))
      .then((found) => own === latest.current && setHere(found));
  }
  function forget() {
    latest.current++;
    setHere({ status: "unused" });
  }
  return { here, locate, forget };
}
