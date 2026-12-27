"use client";

import { useEffect } from "react";
import { useWords } from "../../components/words.tsx";
import { keepUp } from "./change-alerts.ts";
import { readSupport } from "./browser.ts";

/** Without anything to see. Does nothing for the visitors who did not ask for notifications. */
export function KeepAlerts() {
  const { lang, region } = useWords();
  useEffect(() => {
    // The next visit tries again.
    if (readSupport() === "yes") keepUp({ region, lang }).catch(() => {});
  }, [region, lang]);
  return null;
}
