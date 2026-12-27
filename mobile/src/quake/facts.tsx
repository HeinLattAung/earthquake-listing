import type { ReactNode } from "react";
import { View } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { type Group, howUsual } from "../../../src/core/surroundings.ts";
import { PLAIN } from "../colours.ts";
import { Button } from "../parts/button.tsx";
import { Phrases } from "../parts/text.tsx";
import { useWords } from "../settings.tsx";
import { Depth } from "./depth.tsx";
import { useOpen } from "./use-open.ts";

type FactsProps = { quake: Earthquake; around: Catalogue; group: Group | null };

export function Facts({ quake, around, group }: FactsProps) {
  const t = useWords();
  const open = useOpen();
  const link = group && group.main.id !== quake.id ? t.describeLink(quake, group) : null;
  return (
    <View style={{ gap: 20 }}>
      <Fact name={<Depth depth={quake.depth} />}>{t.describeDepth(quake)}</Fact>
      <Fact
        name={t.page.whoFelt}
      >{`${t.describeReports(quake) || (quake.source ? t.page.onlyService : t.page.noReports)} ${t.page.manyDoNot}`}</Fact>
      <Fact name={t.page.howUsual}>{t.describeHowUsual(howUsual(quake, around))}</Fact>
      <Fact
        name={t.page.beforeAfter}
        // A link inside a sentence is too small for a finger, so it is below the sentence.
        action={
          link && (
            <Button isLink onPress={() => open(group!.main)}>
              {link.name}
            </Button>
          )
        }
      >
        {!group ? t.page.alone : link ? link.before + link.name + link.after : t.describeWhatFollowed(group)}
      </Fact>
    </View>
  );
}

function Fact({ name, children, action }: { name: ReactNode; children: string; action?: ReactNode }) {
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: PLAIN.line, paddingTop: 12 }}>
      {typeof name === "string" ? (
        <Phrases kind="strong" accessibilityRole="header">
          {name}
        </Phrases>
      ) : (
        name
      )}
      <Phrases colour="soft" style={{ marginTop: 4 }}>
        {children}
      </Phrases>
      {action}
    </View>
  );
}
