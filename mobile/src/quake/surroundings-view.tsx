import { useMemo, useState } from "react";
import { View } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { FOLLOWED_FOR } from "../../../src/core/surroundings.ts";
import type { Span } from "../../../src/features/plots/local-layout.ts";
import { Choice } from "../parts/choice.tsx";
import { Phrases } from "../parts/text.tsx";
import { Underground } from "../parts/underground.tsx";
import { LocalPlot } from "../plots/axis-plot.tsx";
import { SectionPlot } from "../plots/depth-plots.tsx";
import { useWords } from "../settings.tsx";
import { DepthLegend } from "./depth.tsx";
import { QuakeDetails } from "./quake-details.tsx";

type SurroundingsViewProps = {
  centre: Earthquake;
  /** Everything nearby since 1900, newest first, with the earthquake itself. */
  around: Catalogue;
  /** What belongs to its group, when it is the strongest of one. */
  followers: Catalogue;
  city: City | null;
  now: number;
};

/** The map, the timeline and the cut through the ground share one selection. */
export function SurroundingsView({ centre, around, followers, city, now }: SurroundingsViewProps) {
  const t = useWords();
  const until = Math.min(now, centre.time + FOLLOWED_FOR);
  const after = useMemo(() => {
    const group = new Set([centre.id, ...followers.map(({ id }) => id)]);
    return around.filter((quake) => group.has(quake.id) && quake.time <= until);
  }, [around, centre, followers, until]);

  const canFollow = after.length > 1;
  const [wanted, setWanted] = useState<"after" | "1900" | null>(null);
  // Until the reader chooses, the first earthquake that follows changes the view.
  const view = canFollow ? (wanted ?? "after") : "1900";
  const [selectedId, setSelectedId] = useState(centre.id);

  const quakes = view === "after" ? after : around;
  const span = useMemo((): Span => (view === "after" ? { from: "quake", until } : { from: "1900" }), [view, until]);
  const indexOf = (id: string) => quakes.findIndex((quake) => quake.id === id);
  const position = indexOf(selectedId) >= 0 ? indexOf(selectedId) : indexOf(centre.id);
  const marked = quakes[position] ?? centre;
  const select = (quake: Earthquake) => setSelectedId(quake.id);
  const step = (by: number) => {
    const next = quakes[position + by];
    return next && (() => select(next));
  };
  const plot = { quakes, centre, city, marked, fades: wanted !== null, onSelect: select };

  return (
    <>
      <View style={{ marginTop: 32, marginBottom: 16 }}>
        <Phrases kind="list" accessibilityRole="header">
          {view === "after"
            ? t.page.followed(after.length - 1, until === centre.time + FOLLOWED_FOR)
            : t.page.hereSince1900(around.length)}
        </Phrases>
        <Phrases kind="small" colour="soft" style={{ marginTop: 2 }}>
          {view === "after" ? t.page.rule : t.page.within}
        </Phrases>
      </View>
      {canFollow && (
        <View style={{ marginBottom: 16 }}>
          <Choice
            label={t.page.shown}
            options={[
              { value: "after", label: t.page.whatFollowed },
              { value: "1900", label: t.common.since1900 },
            ]}
            value={view}
            onChange={setWanted}
          />
        </View>
      )}
      <LocalPlot {...plot} span={span} now={now} />
      <QuakeDetails
        quake={marked}
        title={marked.id === centre.id ? t.page.thisOne : undefined}
        city={city}
        canOpen={marked.id !== centre.id}
        onEarlier={step(1)}
        onLater={step(-1)}
      />
      <DepthLegend />
      <Underground>
        <Phrases kind="headline" accessibilityRole="header">
          {t.page.below}
        </Phrases>
        <Phrases colour="soft" style={{ marginTop: 10, marginBottom: 20 }}>
          {t.page.belowText}
        </Phrases>
        <SectionPlot {...plot} view={view} />
      </Underground>
    </>
  );
}
