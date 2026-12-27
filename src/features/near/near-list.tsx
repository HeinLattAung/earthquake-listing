import Link from "next/link";
import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import type { Found } from "../../core/near.ts";
import { Depth } from "../earthquake/depth.tsx";
import { quakePath } from "../earthquake/quake-path.ts";

/** The distance is what people look for here, so it is as large as the magnitude. */
export function NearList({ found }: { found: readonly Found[] }) {
  const t = useWords();
  return (
    <ol className="-mx-2 border-b border-line">
      {found.map(({ quake, km }) => (
        <li key={quake.id}>
          <Link
            href={quakePath(t, quake)}
            prefetch={false}
            className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-3 border-t border-line px-2 py-2.5 transition-colors hover:bg-hover active:bg-press md:grid-cols-[3.25rem_1fr_auto]"
          >
            <span className="type-list">
              <span className="sr-only">{t.common.magnitude} </span>
              {t.magnitude(quake.magnitude)}
            </span>
            <span className="min-w-0 wrap-anywhere">
              <Phrases>{t.place(quake.place)}</Phrases>
              <span className="type-small flex flex-wrap gap-x-4 text-soft">
                <span className="whitespace-nowrap">{t.formatDay(quake.time)}</span>
                <Depth depth={quake.depth} />
              </span>
            </span>
            <span className="text-right">
              <span className="type-list block">{t.number(Math.round(km))}</span>
              <span className="type-small block text-soft">
                {t.near.km}
                <span className="sr-only"> {t.near.away}</span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
