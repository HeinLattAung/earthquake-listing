import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RegionId } from "../../../src/core/region.ts";
import type { Kept, List, Loaded } from "../../../src/data/earthquake-list.ts";

/** Only of the country that is open. */
const KEY = "last-list";
type KeptList = Kept & { region: RegionId };
/** One answer of USGS is written once, although the app asks every ten seconds. */
let written = "";

/** Networks often fail after a strong earthquake. Then the app opens with the list it saw last, and says how old it is. */
export async function openLastList(region: RegionId, list: List) {
  try {
    const kept = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "null") as KeptList | null;
    if (kept?.region === region) list.startWith(kept);
  } catch {
    // Then the list that came with the app is shown.
  }
}

export function keepList(region: RegionId, list: List, loaded: Loaded) {
  const name = `${region} ${loaded.asOf}`;
  if (!loaded.isLive || name === written) return;
  written = name;
  AsyncStorage.setItem(KEY, JSON.stringify({ region, ...list.toKeep(loaded) } satisfies KeptList)).catch(() => {});
}
