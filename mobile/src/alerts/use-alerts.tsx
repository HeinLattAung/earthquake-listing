import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { AppState } from "react-native";
import {
  isOutdated,
  langFor,
  type SavedAlerts,
  tellServer,
  unsubscribe,
  type Wanted,
} from "../../../src/data/alerts.ts";
import { useWords } from "../settings.tsx";
import { askPermission, dropAddress, findAddress, hasMessages, type Permission, readPermission } from "./phone.ts";

const KEY = "alerts";

type Alerts = {
  /** What the server knows, or null when the notifications are off. */
  saved: SavedAlerts | null;
  /** "none": this phone cannot get messages. */
  permission: Permission | "none";
  turnOn: (wanted: Wanted) => Promise<void>;
  turnOff: () => Promise<void>;
};
const AlertsContext = createContext<Alerts | null>(null);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const t = useWords();
  const { region } = t;
  const [saved, setSaved] = useState<SavedAlerts | null>(null);
  const [permission, setPermission] = useState<Permission | "none">(hasMessages() ? "open" : "none");

  const keep = useCallback(async (next: SavedAlerts | null) => {
    if (next) await AsyncStorage.setItem(KEY, JSON.stringify(next));
    else await AsyncStorage.removeItem(KEY);
    setSaved(next);
  }, []);

  useEffect(() => {
    if (!hasMessages()) return;
    const look = async () => {
      const text = await AsyncStorage.getItem(KEY);
      const known = text ? (JSON.parse(text) as SavedAlerts) : null;
      setSaved(known);
      const allowed = await readPermission();
      setPermission(allowed);
      if (!known || allowed !== "granted") return;
      const address = await findAddress();
      const lang = langFor(known, { region, lang: t.lang });
      if (known.lang !== lang || isOutdated(known, address.address)) {
        await keep(await tellServer(address, { ...known, lang }));
      }
    };
    // When it fails, the next time the app opens tries again.
    const lookQuietly = () => void look().catch(() => {});
    lookQuietly();
    // People allow notifications in the settings of the phone and come back.
    const listening = AppState.addEventListener("change", (state) => state === "active" && lookQuietly());
    return () => listening.remove();
  }, [region, t.lang, keep]);

  async function turnOn(wanted: Wanted) {
    const allowed = await askPermission(t);
    setPermission(allowed);
    if (allowed === "granted") await keep(await tellServer(await findAddress(), wanted));
  }
  async function turnOff() {
    const address = saved?.address;
    await dropAddress();
    await keep(null);
    // A message to an address that ended makes the server delete it too.
    if (address) await unsubscribe(address).catch(() => {});
  }
  return <AlertsContext value={{ saved, permission, turnOn, turnOff }}>{children}</AlertsContext>;
}

export function useAlerts(): Alerts {
  const alerts = useContext(AlertsContext);
  if (!alerts) throw new Error("AlertsProvider is missing");
  return alerts;
}
