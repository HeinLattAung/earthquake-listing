"use client";

import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import { cn } from "cn";
import type { ReactNode } from "react";
import type { Headline as HeadlineData } from "../../core/headline.ts";

type BannerProps = {
  title: string;
  /** A red band, joined to the site header, which then needs `isAlarm`. */
  isAlarm: boolean;
  children: ReactNode;
  /** How fresh the data is. */
  note?: ReactNode;
  /** The visitor's city. */
  aside?: ReactNode;
};

/** The top of a page about one earthquake. */
export function Banner({ title, isAlarm, children, note, aside }: BannerProps) {
  return (
    <section className={cn(isAlarm && "surface-alarm")}>
      <div
        className={cn(
          "wrap grid items-end gap-x-12 gap-y-4 md:grid-cols-[1fr_auto]",
          isAlarm ? "pt-4 pb-6 md:py-10" : "pt-3 pb-4 md:pt-6 md:pb-7",
        )}
      >
        <div>
          <h1 className={isAlarm ? "type-headline-strong max-w-[8.33em]" : "type-headline max-w-[13.45em]"}>
            {/* "280 km" stays on one line. */}
            <Phrases>{title.replace(/(\d) km /g, "$1\u00a0km ")}</Phrases>
          </h1>
          <p className={cn("mt-3.5 max-w-[62ch] text-soft", isAlarm ? "type-lead-strong" : "type-lead")}>{children}</p>
          {note && <p className="type-small mt-1.5 max-w-[80ch] text-soft">{note}</p>}
        </div>
        {aside}
      </div>
    </section>
  );
}

type HeadlineProps = { headline: HeadlineData; now: number; note?: ReactNode; aside?: ReactNode };

export function Headline({ headline: { quake, isStrong, since }, now, note, aside }: HeadlineProps) {
  const t = useWords();
  return (
    <Banner title={t.describeQuake(quake)} isAlarm={isStrong} note={note} aside={aside}>
      {isStrong ? t.now.strong(quake, since, now) : t.now.latest(quake.time, now)}
    </Banner>
  );
}
