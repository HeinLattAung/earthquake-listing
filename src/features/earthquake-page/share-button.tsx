"use client";

import { useWords } from "../../components/words.tsx";
import { useEffect, useState } from "react";
import { Button } from "../../components/ui/button.tsx";

/** The phone's own share menu, or a copied link where there is none. */
export function ShareButton({ title }: { title: string }) {
  const { page } = useWords();
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  async function share() {
    const url = location.origin + location.pathname;
    const isTouch = matchMedia("(pointer: coarse)").matches;
    try {
      if (isTouch && navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch (error) {
      // Closing the share menu is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setResult("failed");
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center">
      <Button kind="outline" onClick={share}>
        {page.share}
      </Button>
      <span role="status" className={result ? "ml-4" : undefined}>
        {result === "copied" && page.copied}
        {result === "failed" && page.copyFailed}
      </span>
    </span>
  );
}
