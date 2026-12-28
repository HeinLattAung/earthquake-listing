import {
  Accuracy,
  enableNetworkProviderAsync,
  getCurrentPositionAsync,
  getLastKnownPositionAsync,
  getProviderStatusAsync,
  requestForegroundPermissionsAsync,
} from "expo-location";
import { useRef, useState } from "react";
import type { Point } from "../../../src/core/earthquake.ts";

type Here =
  | { status: "unused" | "waiting" }
  /** The app may not know it, the phone has it switched off, or the phone did not find it. */
  | { status: "refused" | "off" | "failed" }
  /** `rough` is how far off it can be, in kilometres. */
  | { status: "found"; point: Point; rough: number };

const PATIENCE = 20_000;
const FRESH_FOR = 300_000;
/** When nothing newer can be found. */
const USABLE_FOR = 3_600_000;

const wait = (time: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), time));

/**
 * A town is close enough, so the app only asks for the approximate location. For that Android uses Wi-Fi and phone
 * masts and never satellites, so without its "Location Accuracy" there is nothing to wait for.
 */
async function ask(): Promise<Here> {
  const { granted } = await requestForegroundPermissionsAsync();
  if (!granted) return { status: "refused" };
  const { locationServicesEnabled, networkAvailable } = await getProviderStatusAsync();
  if (!locationServicesEnabled) return { status: "off" };
  const recent = await getLastKnownPositionAsync({ maxAge: FRESH_FOR });
  if (!recent && networkAvailable === false) return { status: "off" };
  const position =
    recent ??
    (await Promise.race([getCurrentPositionAsync({ accuracy: Accuracy.Low }).catch(() => null), wait(PATIENCE)])) ??
    (await getLastKnownPositionAsync({ maxAge: USABLE_FOR }));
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
  /** Android asks whether to switch on what is missing. */
  function switchOn() {
    const own = latest.current;
    enableNetworkProviderAsync().then(
      () => own === latest.current && locate(),
      // The reader said no, and the message is still there.
      () => {},
    );
  }
  function forget() {
    latest.current++;
    setHere({ status: "unused" });
  }
  return { here, locate, switchOn, forget };
}
