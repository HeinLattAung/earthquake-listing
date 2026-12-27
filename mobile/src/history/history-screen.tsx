import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import {
  applyFilters,
  type Filters,
  firstOf,
  NEAR_KM,
  noFilters,
  writeFilters,
  yearRange,
} from "../../../src/core/filters.ts";
import { momentOf } from "../../../src/core/time.ts";
import { PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { AxisPlot } from "../plots/axis-plot.tsx";
import { Depth, DepthLegend } from "../quake/depth.tsx";
import { QuakeDetails } from "../quake/quake-details.tsx";
import { QuakeRow, rowStyles } from "../quake/quake-row.tsx";
import { useSettings, useWords } from "../settings.tsx";
import { Decades } from "./decades.tsx";
import { FilterBar } from "./filter-bar.tsx";

const PAGE = 50;

/** Every earthquake since 1900. A link from the page of an earthquake can choose a town. */
export function HistoryScreen() {
  const { near } = useLocalSearchParams<{ near?: string }>();
  const { t, region } = useSettings();
  const { loaded } = useQuakes();
  if (!loaded) return <Screen top={<Words colour="soft">{t.common.loading}</Words>} />;
  // Another town begins with only that filter.
  return (
    <History key={`${region.id} ${near ?? ""}`} startNear={region.towns.find(({ name }) => name === near) ?? null} />
  );
}

function History({ startNear }: { startNear: City | null }) {
  const { t, region, city } = useSettings();
  const { catalogue, isLive, asOf, changedAt: now } = useQuakes().loaded!;
  // The year of the region, which can begin earlier than here.
  const thisYear = momentOf(now, region.timeZone).year;
  const [filters, setFilters] = useState((): Filters => ({ ...noFilters(thisYear), near: startNear }));
  const [length, setLength] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasChanged, setHasChanged] = useState(false);

  const found = useMemo(() => applyFilters(catalogue, filters, now, region), [catalogue, filters, now, region]);
  const rows = useMemo(() => firstOf(found, filters.sort, length), [found, filters.sort, length]);
  const range = useMemo(() => yearRange(filters, now, region), [filters, now, region]);
  const update = (changes: Partial<Filters>) => {
    setFilters({ ...filters, ...changes });
    setLength(PAGE);
    setHasChanged(true);
  };

  // The selection, or else the first of the list.
  const indexOf = (id: string | null | undefined) => found.findIndex((quake) => quake.id === id);
  const chosen = indexOf(selectedId);
  const position = chosen >= 0 ? chosen : indexOf(rows[0]?.id);
  const marked = found[position];
  const select = (quake: Earthquake) => setSelectedId(quake.id);
  const step = (by: number) => {
    const next = found[position + by];
    return next && (() => select(next));
  };
  const isFiltered = writeFilters({ ...filters, sort: "newest" }, thisYear) !== "";
  const measuredFrom = filters.near ?? city;

  return (
    <Screen
      top={
        <>
          <FilterBar filters={filters} thisYear={thisYear} onChange={update} />
          {/* Below the filters, because its height changes with them. */}
          <View accessibilityLiveRegion="polite" style={{ marginTop: 28 }}>
            <Phrases kind="headline" accessibilityRole="header">
              {t.describeResult(found.length, filters, thisYear)}
            </Phrases>
          </View>
          <Phrases kind="small" colour="soft" style={{ marginTop: 8 }}>
            {t.common.incomplete}
          </Phrases>
          {isFiltered && (
            <Button
              style={{ alignSelf: "flex-start" }}
              onPress={() => update({ ...noFilters(thisYear), sort: filters.sort })}
            >
              {t.history.clear}
            </Button>
          )}
        </>
      }
    >
      {!isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>}
      {!marked ? (
        <Notice title={isFiltered ? t.history.nothing : t.now.nothingListed}>
          {isFiltered ? t.history.nothingText : t.now.nothingListedText}
        </Notice>
      ) : (
        <>
          <AxisPlot
            quakes={found}
            period="all"
            range={range}
            around={filters.near ? NEAR_KM : undefined}
            view={writeFilters({ ...filters, sort: "newest" }, thisYear)}
            now={now}
            city={measuredFrom}
            marked={marked}
            fades={hasChanged}
            onSelect={select}
          />
          <QuakeDetails quake={marked} city={measuredFrom} canOpen onEarlier={step(1)} onLater={step(-1)} />
          <DepthLegend />

          <View style={{ marginTop: 32, marginBottom: 16, gap: 12 }}>
            <Phrases kind="list" accessibilityRole="header">
              {filters.sort === "strongest" ? t.history.strongestFirst : t.history.newestFirst}
            </Phrases>
            <Choice
              label={t.history.order}
              options={[
                { value: "newest", label: t.history.newest },
                { value: "strongest", label: t.history.strongest },
              ]}
              value={filters.sort}
              onChange={(sort) => update({ sort })}
            />
          </View>
          {rows.map((quake) => (
            <Row key={quake.id} quake={quake} near={filters.near} />
          ))}
          <View style={styles.end}>
            {rows.length < found.length && (
              <Button kind="outline" onPress={() => setLength(length + PAGE)}>
                {t.history.showMore(Math.min(PAGE, found.length - rows.length))}
              </Button>
            )}
            <Words colour="soft">{t.history.shown(rows.length, found.length)}</Words>
          </View>
        </>
      )}
      <Decades catalogue={catalogue} thisYear={thisYear} />
    </Screen>
  );
}

function Row({ quake, near }: { quake: Earthquake; near: City | null }) {
  const t = useWords();
  // The place already says it when it is measured from the same town.
  const isSaid = near && quake.place.endsWith(` of ${near.name}`);
  const note = t.describeNote(quake, isSaid ? null : near);
  const day = t.formatDay(quake.time);
  return (
    <QuakeRow quake={quake} details={[note, t.depthOf(quake.depth), day]} side={<Words colour="soft">{day}</Words>}>
      <View style={rowStyles.facts}>
        {note !== "" && (
          <Phrases kind="small" colour="soft">
            {note}
          </Phrases>
        )}
        <Depth depth={quake.depth} isSmall />
      </View>
    </QuakeRow>
  );
}

const styles = StyleSheet.create({
  end: { borderTopWidth: 1, borderTopColor: PLAIN.line, paddingTop: 20, gap: 12 },
});
