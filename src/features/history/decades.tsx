"use client";

import { useWords } from "../../components/words.tsx";
import type { Decade } from "../../core/filters.ts";

/** Two counts side by side: the list grows, the strong earthquakes do not. */
export function Decades({ decades }: { decades: Decade[] }) {
  const { history, number } = useWords();
  const most = {
    all: Math.max(1, ...decades.map(({ all }) => all)),
    strong: Math.max(1, ...decades.map(({ strong }) => strong)),
  };
  return (
    <section className="wrap grid gap-x-16 gap-y-6 pt-10 pb-14 md:pt-14 lg:grid-cols-[22rem_1fr]">
      <div>
        <h2 className="type-section">{history.grew}</h2>
        {history.grewText.map((text) => (
          <p key={text} className="mt-2.5 max-w-[60ch] text-soft">
            {text}
          </p>
        ))}
        <p className="type-small mt-2.5 text-soft">{history.ownScale}</p>
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-left align-bottom">
            <th scope="col" className="w-28 pb-2 font-strong">
              {history.decade}
            </th>
            <th scope="col" className="pb-2 font-strong">
              {history.allListed}
            </th>
            <th scope="col" className="w-[42%] pb-2 pl-4 font-strong">
              {history.strongOnes}
            </th>
          </tr>
        </thead>
        <tbody>
          {decades.map(({ from, all, strong }, i) => (
            <tr key={from} className="border-t border-line">
              <th scope="row" className="py-1 text-left [font-weight:400] text-soft">
                {history.decadeOf(from, i === decades.length - 1)}
              </th>
              <td className="py-1">
                <Bar share={all / most.all} count={number(all)} />
              </td>
              <td className="py-1 pl-4">
                <Bar share={strong / most.strong} count={number(strong)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Bar({ share, count }: { share: number; count: string }) {
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="h-3 min-w-px shrink-0 bg-control"
        style={{ width: `calc((100% - 3rem) * ${share})` }}
      />
      {count}
    </span>
  );
}
