"use client";

import { useEffect, useState } from "react";
import { useWords } from "../../components/words.tsx";

/** "28 March 2025 at 12:50 Myanmar time, 20 months ago." It stays right while the page is open. */
export function When({ time, now }: { time: number; now: number }) {
  const t = useWords();
  /** `now` is the clock of the server, because the visitor's can be wrong. */
  const [passed, setPassed] = useState(0);

  useEffect(() => {
    const opened = Date.now();
    const timer = setInterval(() => setPassed(Math.floor((Date.now() - opened) / 1000)), 20_000);
    return () => clearInterval(timer);
  }, [now]);

  // How long ago is kept on one line.
  return t.page.when(time, t.timeAgo(time, now + passed).replaceAll(" ", "\u00a0"));
}
