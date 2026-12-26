"use client";

import { Phrases } from "../../components/phrases.tsx";
import { useWords } from "../../components/words.tsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonStyle } from "../../components/ui/button-style.ts";
import { Notice } from "../../components/ui/notice.tsx";
import { Skeleton } from "../../components/ui/skeleton.tsx";
import type { City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { quakePath } from "./quake-path.ts";

const rowStyle =
  "grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-3 border-t border-line px-2 py-2.5 text-left md:grid-cols-[3.25rem_1fr_auto]";

type QuakeListProps = {
  title: string;
  quakes: readonly Earthquake[];
  city?: City | null;
  selectedId?: string;
  /** Marks the row. The selected row then has a link to its page. Without this, each row is that link. */
  onSelect?: (quake: Earthquake) => void;
  empty?: ReactNode;
};

export function QuakeList({ title, quakes, city, selectedId, onSelect, empty }: QuakeListProps) {
  const t = useWords();
  return (
    <section>
      <h2 className="type-list mb-2">
        <Phrases>{title}</Phrases>
      </h2>
      {quakes.length === 0 ? (
        empty
      ) : (
        <ol className="-mx-2">
          {quakes.map((quake) => (
            <li key={quake.id} className={onSelect && quake.id === selectedId ? "bg-selected" : undefined}>
              {onSelect ? (
                <button
                  type="button"
                  aria-pressed={quake.id === selectedId}
                  onClick={() => onSelect(quake)}
                  className={`${rowStyle} group transition-colors hover:bg-hover active:bg-press aria-pressed:bg-selected`}
                >
                  <RowText quake={quake} city={city} />
                </button>
              ) : (
                <Link
                  href={quakePath(t.lang, quake)}
                  className={`${rowStyle} transition-colors hover:bg-hover active:bg-press`}
                >
                  <RowText quake={quake} city={city} />
                </Link>
              )}
              {onSelect && quake.id === selectedId && (
                <Link
                  href={quakePath(t.lang, quake)}
                  className={buttonStyle({ kind: "text", className: "ml-15 md:ml-18" })}
                >
                  {t.common.open}
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function RowText({ quake, city }: { quake: Earthquake; city?: City | null }) {
  const t = useWords();
  const note = t.describeNote(quake, city);
  return (
    <>
      <span className="type-list">
        <span className="sr-only">{t.common.magnitude} </span>
        {t.magnitude(quake.magnitude)}
      </span>
      <span className="min-w-0 wrap-anywhere">
        <Phrases>{t.place(quake.place)}</Phrases>
        {note && <span className="type-small block text-soft group-aria-pressed:text-selected-soft">{note}</span>}
      </span>
      <span className="text-soft group-aria-pressed:text-selected-soft">{t.formatDay(quake.time)}</span>
    </>
  );
}

/** The same height as real rows, so nothing jumps when they arrive. */
export function QuakeListLoading({ title, rows = 6 }: { title: string; rows?: number }) {
  const t = useWords();
  return (
    <section aria-busy>
      <h2 className="type-list mb-2">
        <Phrases>{title}</Phrases>
      </h2>
      <p role="status" className="sr-only">
        {t.common.loading}
      </p>
      <div className="-mx-2" aria-hidden>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={rowStyle}>
            <span className="type-list flex h-[1lh] items-center">
              <Skeleton className="h-4 w-7" />
            </span>
            <span>
              <span className="flex h-[1lh] items-center">
                <Skeleton className="h-3.5 w-3/4" />
              </span>
              <span className="type-small flex h-[1lh] items-center">
                <Skeleton className="h-3 w-2/5" />
              </span>
            </span>
            <span className="flex h-[1lh] items-center">
              <Skeleton className="h-3.5 w-20" />
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function QuakeListFailed({ title, action }: { title: string; action?: ReactNode }) {
  const t = useWords();
  return (
    <section>
      <h2 className="type-list mb-2">
        <Phrases>{title}</Phrases>
      </h2>
      <Notice kind="problem" title={t.common.listFailed} action={action}>
        {t.common.checkConnection}
      </Notice>
    </section>
  );
}
