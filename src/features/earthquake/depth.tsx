"use client";

import { useWords } from "../../components/words.tsx";
import { cn } from "cn";
import { DEPTHS, type DepthKind, depthKind } from "../../core/depth.ts";

const COLOUR = { shallow: "bg-shallow", middle: "bg-middle", deep: "bg-deep" };

/** Always next to the depth in words: the colour alone says nothing to some readers. */
function DepthDot({ kind }: { kind: DepthKind }) {
  return <span aria-hidden className={cn("depth-dot inline-block size-3 shrink-0 rounded-full", COLOUR[kind])} />;
}

export function Depth({ depth }: { depth: number | null }) {
  const { depthOf } = useWords();
  if (depth === null) return <>{capital(depthOf(null))}</>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <DepthDot kind={depthKind(depth)} />
      {depthOf(depth)}
    </span>
  );
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

export function DepthLegend() {
  const { common } = useWords();
  return (
    <div className="type-small">
      <h3 className="font-strong">{common.depth}</h3>
      <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-1 md:grid">
        {DEPTHS.map((kind) => (
          <li key={kind} className="flex items-center gap-2.5">
            <DepthDot kind={kind} />
            {common.depths[kind]}
          </li>
        ))}
      </ul>
    </div>
  );
}
