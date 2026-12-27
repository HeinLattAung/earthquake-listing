"use client";

import Link from "next/link";
import { BRAND } from "../words/brand.ts";
import { pathIn } from "../words/langs.ts";
import { buttonStyle } from "./ui/button-style.ts";
import { useWords } from "./words.tsx";

export function SiteFooter() {
  const t = useWords();
  return (
    // Room for the bar at the bottom of a phone.
    <footer className="wrap max-md:pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
      <div className="type-small border-t border-line pt-6 pb-12 text-soft">
        <p lang="en" className="font-strong text-ink">
          {BRAND}
        </p>
        <p className="mt-1 max-w-[80ch]">{t.site.footer}</p>
        <Link
          // The list is only in English.
          href={pathIn({ lang: "en", region: t.region }, "/countries")}
          prefetch={false}
          hrefLang="en"
          className={buttonStyle({ kind: "text", className: "mt-2" })}
        >
          {t.countries.title}
        </Link>
      </div>
    </footer>
  );
}
