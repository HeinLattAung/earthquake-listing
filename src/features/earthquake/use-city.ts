import { useSyncExternalStore } from "react";
import { CITIES, type City } from "../../core/cities.ts";

const KEY = "city";
const listeners = new Set<() => void>();
/** Some browsers block storage. Then the choice lasts until the page closes. */
let unsaved: string | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? unsaved;
  } catch {
    return unsaved;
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

export function chooseCity(name: string) {
  unsaved = name || null;
  try {
    if (name) localStorage.setItem(KEY, name);
    else localStorage.removeItem(KEY);
  } catch {
    // Kept in `unsaved`.
  }
  listeners.forEach((listener) => listener());
}

/** The visitor's city. It never leaves the device, so the server does not know it. */
export function useCity(): City | null {
  const name = useSyncExternalStore(subscribe, read, () => null);
  return CITIES.find((city) => city.name === name) ?? null;
}
