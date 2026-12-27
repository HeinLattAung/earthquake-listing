"use client";

import Link from "next/link";
import type { RegionId } from "../core/region.ts";
import { pathIn } from "../words/langs.ts";
import { Phrases } from "./phrases.tsx";
import { SiteFooter } from "./site-footer.tsx";
import { SiteHeader } from "./site-header.tsx";
import { buttonStyle } from "./ui/button-style.ts";
import { useRegion, useWords } from "./words.tsx";

/** What is missing: any page, an earthquake, or an earthquake while USGS cannot be reached. */
export function MissingPage({ what }: { what: "page" | "quake" | "notNow" }) {
  const t = useWords();
  const { missing } = t;
  return (
    <>
      <SiteHeader path="/" isElsewhere />
      <main id="content" className="wrap min-h-[50vh] pt-4 pb-14 md:pt-10">
        <h1 className="type-headline max-w-[13.45em]">
          <Phrases>{missing[what]}</Phrases>
        </h1>
        <p className="type-lead mt-3.5 mb-7 max-w-[62ch] text-soft">{missing[`${what}Text`]}</p>
        <Link href={pathIn(t, "/")} className={buttonStyle()}>
          {missing.toLatest}
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}

export function MissingQuake({ live }: { live: readonly RegionId[] }) {
  return <MissingPage what={live.includes(useRegion().id) ? "quake" : "notNow"} />;
}
