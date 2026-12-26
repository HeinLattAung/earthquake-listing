"use client";

import { cn } from "cn";
import Link from "next/link";
import { pathIn, wordsFor } from "../words/words.ts";
import { useWords } from "./words.tsx";

type SiteHeaderProps = {
  /** The address of this page without the language. */
  path: string;
  isAlarm?: boolean;
  /** `path` is only where the language switch leads. */
  isElsewhere?: boolean;
};

export function SiteHeader({ path, isAlarm = false, isElsewhere = false }: SiteHeaderProps) {
  const { lang, site } = useWords();
  const other = lang === "en" ? "my" : "en";
  const otherPath = pathIn(other, path);
  const pages = [
    { href: "/", label: site.now },
    { href: "/history", label: site.history },
  ];
  const linkStyle =
    "border-b-2 border-transparent py-2.5 transition-colors hover:border-control aria-[current=page]:border-ink";

  return (
    <header className={cn(isAlarm && "surface-alarm")}>
      <div className="wrap flex min-h-14 items-center gap-x-3 max-[359px]:flex-wrap md:min-h-18 md:gap-x-7">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-1 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2.5 focus:text-page"
        >
          {site.skip}
        </a>
        <Link
          // One line, also with the letters that show before ours arrive. A second line would push the page down.
          href={pathIn(lang, "/")}
          className="mr-auto min-w-0 overflow-hidden py-2.5 font-strong whitespace-nowrap md:[font-stretch:112%]"
        >
          {site.name}
        </Link>
        <nav aria-label={site.menu} className="flex gap-3 md:gap-7">
          {pages.map(({ href, label }) => (
            <Link
              key={href}
              href={pathIn(lang, href)}
              aria-current={path === href && !isElsewhere ? "page" : undefined}
              className={linkStyle}
            >
              {label}
            </Link>
          ))}
          {/* A full page load, so the language of the document and its letters change too. */}
          <a
            href={otherPath}
            lang={other}
            hrefLang={other}
            // The filters and the selection come along.
            onClick={(event) => (event.currentTarget.href = otherPath + location.search)}
            // One word is not worth the whole Burmese font, so it has its own small file.
            className={cn(linkStyle, other === "my" && "[font-family:'Burmese_Word',system-ui]")}
          >
            {wordsFor(other).site.language}
          </a>
        </nav>
      </div>
    </header>
  );
}
