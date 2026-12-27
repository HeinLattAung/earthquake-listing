import { useSyncExternalStore } from "react";
import { useRegion } from "../../components/words.tsx";
import type { City } from "../../core/cities.ts";
import type { Region } from "../../core/region.ts";

/** Each country has its own. */
const keyOf = ({ id }: Region) => (id === "myanmar" ? "city" : `city ${id}`);
const listeners = new Set<() => void>();
/** Some browsers block storage. Then the choice lasts until the page closes. */
const unsaved = new Map<string, string>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? unsaved.get(key) ?? null;
  } catch {
    return unsaved.get(key) ?? null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed it.
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

export function chooseCity(region: Region, name: string) {
  const key = keyOf(region);
  if (name) unsaved.set(key, name);
  else unsaved.delete(key);
  try {
    if (name) localStorage.setItem(key, name);
    else localStorage.removeItem(key);
  } catch {
    // Kept in `unsaved`.
  }
  listeners.forEach((listener) => listener());
}

/** The visitor's city, or a smaller town chosen on "Near me". It never leaves the device, so the server does not know it. */
export function useCity(): City | null {
  const region = useRegion();
  const name = useSyncExternalStore(
    subscribe,
    () => read(keyOf(region)),
    () => null,
  );
  return region.towns.find((city) => city.name === name) ?? null;
}
