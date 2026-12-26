import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import { cn } from "cn";
import Link from "next/link";
import type { City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { Depth } from "../earthquake/depth.tsx";
import { quakePath } from "../earthquake/quake-path.ts";

/** One line on a wide screen, two on a phone. */
export function ResultList({ quakes, near }: { quakes: readonly Earthquake[]; near: City | null }) {
  const t = useWords();
  return (
    <ol className="-mx-2 border-b border-line">
      {quakes.map((quake) => {
        // The place already says it when it is measured from the same town.
        const isSaid = near && quake.place.endsWith(` of ${near.name}`);
        const note = t.describeNote(quake, isSaid ? null : near);
        return (
          <li key={quake.id}>
            <Link
              href={quakePath(t.lang, quake)}
              // Hundreds of rows would each ask the server for their page.
              prefetch={false}
              className={cn(
                "grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-3 border-t border-line px-2 py-2.5 transition-colors hover:bg-hover active:bg-press",
                t.lang === "my"
                  ? "md:grid-cols-[3.25rem_1.4fr_1.2fr_11.5rem_6rem]"
                  : "md:grid-cols-[3.25rem_1.4fr_1.2fr_9rem_7rem]",
              )}
            >
              <span className="type-list">
                <span className="sr-only">{t.common.magnitude} </span>
                {t.magnitude(quake.magnitude)}
              </span>
              <span className="min-w-0 wrap-anywhere">
                <Phrases>{t.place(quake.place)}</Phrases>
              </span>
              <span className="type-small order-last col-start-2 col-end-4 flex flex-wrap gap-x-4 text-soft md:contents">
                <span className="empty:hidden md:type-small md:text-soft md:empty:inline">{note}</span>
                <span className="md:type-small md:text-soft">
                  <Depth depth={quake.depth} />
                </span>
              </span>
              <span className="text-right whitespace-nowrap text-soft">{t.formatDay(quake.time)}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
