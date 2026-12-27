import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { City } from "../../src/core/cities.ts";
import type { Region, RegionId } from "../../src/core/region.ts";
import type { List } from "../../src/data/earthquake-list.ts";
import type { Words } from "../../src/words/en.ts";
import { type Lang, LANG_NAMES, langsOf } from "../../src/words/langs.ts";
import { wordsFor } from "../../src/words/words.ts";
import { guessCountry } from "./countries/guess-country.ts";
import { BUILT_IN, type Country, openCountry } from "./countries/open-country.ts";

type Saved = {
  /** The language the reader wants. A country without it is in English. */
  lang: Lang;
  /** Null before the first country. */
  region: RegionId | null;
  /** Each country has its own. */
  cities: Record<RegionId, string>;
};
type Settings = {
  t: Words;
  region: Region;
  list: List;
  city: City | null;
  /** Null when there is a country. Until then the other values are those of Myanmar. */
  start: "loading" | "failed" | "unknown" | null;
  setLang: (lang: Lang) => void;
  setCity: (name: string | null) => void;
  /** Fails when the country has to be loaded and there is no connection. Then the one before stays. */
  setCountry: (id: RegionId) => Promise<void>;
};

const KEY = "settings";
const SettingsContext = createContext<Settings | null>(null);
const isLang = (lang: unknown): lang is Lang => typeof lang === "string" && Object.hasOwn(LANG_NAMES, lang);

async function read(): Promise<Saved> {
  // The language of the phone, until the reader chooses another one.
  const own = getLocales()[0]?.languageCode;
  const first: Saved = { lang: isLang(own) ? own : "en", region: null, cities: {} };
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "{}") as Partial<Saved>;
    return {
      lang: isLang(saved.lang) ? saved.lang : first.lang,
      region: saved.region ?? null,
      cities: saved.cities ?? {},
    };
  } catch {
    // The app also works without what was saved.
    return first;
  }
}

/** Shows nothing until the saved settings are there, so the language never changes in front of the reader. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [country, setCountry] = useState<Country | null>(null);
  /** While there is no country yet. */
  const [start, setStart] = useState<"loading" | "failed" | "unknown">("loading");

  const change = (changes: Partial<Saved>) => setSaved((before) => before && { ...before, ...changes });
  useEffect(() => {
    // When it cannot be saved, the choice lasts until the app closes.
    if (saved?.region) AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
  }, [saved]);

  useEffect(() => {
    void read().then(async (settings) => {
      // Only a country that is on the phone opens at once. Until then the start screen says what happens.
      if (settings.region !== BUILT_IN.region.id) setSaved(settings);
      const id = settings.region ?? (await guessCountry());
      if (!id) return setStart("unknown");
      try {
        setCountry(await openCountry(id));
        // It stays, also on a journey, until the reader chooses another one.
        setSaved({ ...settings, region: id });
      } catch {
        setStart("failed");
      }
    });
  }, []);

  if (!saved) return null;

  async function open(id: RegionId) {
    setCountry(await openCountry(id));
    change({ region: id });
  }

  const { region, list } = country ?? BUILT_IN;
  const lang = langsOf(region.id).includes(saved.lang) ? saved.lang : "en";
  return (
    <SettingsContext
      value={{
        t: wordsFor(lang, region),
        region,
        list,
        city: region.towns.find(({ name }) => name === saved.cities[region.id]) ?? null,
        start: country ? null : start,
        setLang: (lang) => change({ lang }),
        setCity: (city) => {
          const { [region.id]: _, ...others } = saved.cities;
          change({ cities: city ? { ...others, [region.id]: city } : others });
        },
        setCountry: open,
      }}
    >
      {children}
    </SettingsContext>
  );
}

export function useSettings(): Settings {
  const settings = useContext(SettingsContext);
  if (!settings) throw new Error("SettingsProvider is missing");
  return settings;
}
export const useWords = () => useSettings().t;
export const useRegion = () => useSettings().region;
