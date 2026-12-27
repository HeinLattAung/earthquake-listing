import { useSyncExternalStore } from "react";
import type { SavedAlerts } from "../../data/alerts.ts";

const KEY = "alerts";
const listeners = new Set<() => void>();

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const parse = (text: string | null) => (text ? (JSON.parse(text) as SavedAlerts) : null);
export const readSaved = () => parse(read());

/** Throws when the browser blocks storage: then nobody could turn the notifications off later. */
export function save(saved: SavedAlerts | null) {
  if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
  else localStorage.removeItem(KEY);
  listeners.forEach((listener) => listener());
}

function watch(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}

export const useSaved = () => parse(useSyncExternalStore(watch, read, () => null));
