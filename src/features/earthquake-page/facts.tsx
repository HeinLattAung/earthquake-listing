import Link from "next/link";
import type { ReactNode } from "react";
import type { Catalogue } from "../../core/catalogue.ts";
import type { Earthquake } from "../../core/earthquake.ts";
import { type Group, howUsual } from "../../core/surroundings.ts";
import type { Words } from "../../words/en.ts";
import { Depth } from "../earthquake/depth.tsx";
import { quakePath } from "../earthquake/quake-path.ts";

type FactsProps = { quake: Earthquake; around: Catalogue; group: Group | null; t: Words };

/** On the server only: `around` can be a thousand earthquakes. */
export function Facts({ quake, around, group, t }: FactsProps) {
  return (
    <dl className="grid gap-x-10 gap-y-6 md:grid-cols-2 lg:grid-cols-4">
      <Fact name={<Depth depth={quake.depth} />}>{t.describeDepth(quake)}</Fact>
      <Fact name={t.page.whoFelt}>
        {t.describeReports(quake) || (quake.source ? t.page.onlyService : t.page.noReports)} {t.page.manyDoNot}
      </Fact>
      <Fact name={t.page.howUsual}>{t.describeHowUsual(howUsual(quake, around))}</Fact>
      <Fact name={t.page.beforeAfter}>
        <BeforeAndAfter quake={quake} group={group} t={t} />
      </Fact>
    </dl>
  );
}

function BeforeAndAfter({ quake, group, t }: Omit<FactsProps, "around">) {
  if (!group) return t.page.alone;
  if (group.main.id === quake.id) return t.describeWhatFollowed(group);
  const { before, name, after } = t.describeLink(quake, group);
  return (
    <>
      {before}
      <Link href={quakePath(t, group.main)} className="text-ink underline underline-offset-4 hover:decoration-2">
        {name}
      </Link>
      {after}
    </>
  );
}

function Fact({ name, children }: { name: ReactNode; children: ReactNode }) {
  return (
    <div className="border-t border-line pt-3">
      <dt className="flex font-strong">{name}</dt>
      <dd className="mt-1 max-w-[46ch] text-soft">{children}</dd>
    </div>
  );
}
