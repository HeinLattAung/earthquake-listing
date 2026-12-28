"use client";

import { cn } from "cn";
import { Activity, Clock, Globe, MapPin } from "lucide-react";
import Link from "next/link";
import { LANG_NAMES, type Lang, langsOf, pathIn, siteName } from "../words/langs.ts";
import { useRegion, useWords } from "./words.tsx";

type SiteHeaderProps = {
  /** The address of this page without the language. */
  path: string;
  /** What stands behind the "?" when the page arrives, so that a quick click keeps the filters. */
  query?: string;
  isAlarm?: boolean;
  /** `path` is only where the language switch leads. */
  isElsewhere?: boolean;
};

export function SiteHeader({ path, query = "", isAlarm = false, isElsewhere = false }: SiteHeaderProps) {
  const t = useWords();
  const { lang, site } = t;
  const region = useRegion();
  const other = langsOf(region.id).find((each) => each !== lang);
  const pages = [
    { href: "/", label: site.now, Icon: Activity },
    { href: "/near", label: site.near, Icon: MapPin },
    { href: "/history", label: site.history, Icon: Clock },
  ].map((page) => ({ ...page, isCurrent: path === page.href && !isElsewhere }));
  const linkStyle =
    "border-b-2 border-transparent py-2.5 transition-colors hover:border-control aria-[current=page]:border-ink";

  return (
    <>
      <header className={cn(isAlarm && "surface-alarm")}>
        <div className="wrap flex min-h-14 items-center gap-x-3 max-[22.4rem]:gap-x-2 md:min-h-18 md:gap-x-7">
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-1 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2.5 focus:text-page"
          >
            {site.skip}
          </a>
          <Link
            // One line, also with the letters that show before ours arrive. A second line would push the page down.
            href={pathIn(t, "/")}
            className="mr-auto min-w-0 truncate py-2.5 font-strong md:[font-stretch:112%]"
          >
            {site.name}
          </Link>
          <nav aria-label={site.menu} className="flex gap-7 max-md:hidden">
            {pages.map(({ href, label, isCurrent }) => (
              <Link
                key={href}
                href={pathIn(t, href)}
                aria-current={isCurrent ? "page" : undefined}
                className={linkStyle}
              >
                {label}
              </Link>
            ))}
          </nav>
          <Link
            // The list is only in English.
            href={pathIn({ lang: "en", region: region.id }, "/countries")}
            hrefLang="en"
            prefetch={false}
            aria-current={path === "/countries" ? "page" : undefined}
            className={cn(linkStyle, "flex items-center gap-1.5")}
          >
            <Globe aria-hidden className="size-4.5 max-[22.4rem]:hidden" />
            {t.countries.search}
          </Link>
          {other && (
            // The list of countries is only in English.
            <LanguageLink other={other} path={path === "/countries" ? "/" : path} query={query} className={linkStyle} />
          )}
        </div>
      </header>
      {/* On a phone the same links are at the bottom, in reach of the thumb. Outside the header, so it is never red. */}
      <nav
        aria-label={site.menu}
        className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col border-t border-control bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {pages.map(({ href, label, Icon, isCurrent }) => (
          <Link
            key={href}
            href={pathIn(t, href)}
            aria-current={isCurrent ? "page" : undefined}
            className="type-bar -mt-px flex min-h-15 flex-col items-center justify-center border-t-3 border-transparent transition-colors active:bg-press aria-[current=page]:border-ink aria-[current=page]:font-strong"
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

type LanguageLinkProps = { other: Lang; path: string; query: string; className: string };

/** A full page load, so the language of the document and its letters change too. */
function LanguageLink({ other, path, query, className }: LanguageLinkProps) {
  const region = useRegion();
  const otherPath = pathIn({ lang: other, region: region.id }, path);
  return (
    <a
      href={query ? `${otherPath}?${query}` : otherPath}
      lang={other}
      hrefLang={other}
      // Remembered from now on, see earlyScript.
      data-site={siteName({ lang: other, region: region.id })}
      // The filters and the selection come along.
      onClick={(event) => {
        event.currentTarget.href = otherPath + location.search;
      }}
      // One word is not worth a whole font. Burmese has a small file for it, and every device can write Thai.
      className={cn(
        className,
        other === "my" && "[font-family:'Burmese_Word',system-ui]",
        other === "th" && "[font-family:system-ui]",
      )}
    >
      {LANG_NAMES[other]}
    </a>
  );
}
