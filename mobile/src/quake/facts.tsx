import ArrowDownToLine from "lucide-react-native/icons/arrow-down-to-line";
import ChartColumn from "lucide-react-native/icons/chart-column";
import History from "lucide-react-native/icons/history";
import Users from "lucide-react-native/icons/users";
import { View } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { type Group, howUsual } from "../../../src/core/surroundings.ts";
import { colourOf } from "../../../src/features/plots/plot.ts";
import { SEA } from "../colours.ts";
import { Button } from "../parts/button.tsx";
import { IconRow } from "../parts/icon-row.tsx";
import { useWords } from "../settings.tsx";
import { useOpen } from "./use-open.ts";

type FactsProps = { quake: Earthquake; around: Catalogue; group: Group | null };

export function Facts({ quake, around, group }: FactsProps) {
  const t = useWords();
  const open = useOpen();
  const link = group && group.main.id !== quake.id ? t.describeLink(quake, group) : null;
  const depth = t.depthOf(quake.depth);
  const kind = colourOf(quake);
  return (
    <View>
      <IconRow
        icon={ArrowDownToLine}
        // The colour it has on the map.
        colour={kind === "unknown" ? undefined : SEA[kind]}
        title={depth[0]!.toUpperCase() + depth.slice(1)}
      >
        {t.describeDepth(quake)}
      </IconRow>
      <IconRow icon={Users} title={t.page.whoFelt}>
        {`${t.describeReports(quake) || (quake.source ? t.page.onlyService : t.page.noReports)} ${t.page.manyDoNot}`}
      </IconRow>
      <IconRow icon={ChartColumn} title={t.page.howUsual}>
        {t.describeHowUsual(howUsual(quake, around))}
      </IconRow>
      <IconRow
        icon={History}
        title={t.page.beforeAfter}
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
      </IconRow>
    </View>
  );
}
