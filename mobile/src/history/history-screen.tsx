import { useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { View } from "react-native";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { applyFilters, type Filters, NEAR_KM, noFilters, writeFilters, yearRange } from "../../../src/core/filters.ts";
import { distanceKm } from "../../../src/core/geo.ts";
import { momentOf } from "../../../src/core/time.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { useAroundLayout } from "../now/map-layout.ts";
import { MapLegend } from "../now/map-legend.tsx";
import { MapPage } from "../now/map-page.tsx";
import { QuakeMap } from "../now/quake-map.tsx";
import { QuakeTable } from "../now/quake-table.tsx";
import { Button } from "../parts/button.tsx";
import { Notice } from "../parts/notice.tsx";
import type { ScrollRef } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { TimePlot } from "../plots/time-plot.tsx";
import { useOpen } from "../quake/use-open.ts";
import { useSettings } from "../settings.tsx";
import { lasting } from "../still.ts";
import { appWords } from "../words.ts";
import { Decades } from "./decades.tsx";
import { FilterBar } from "./filter-bar.tsx";

const PAGE = 50;
const NONE: Catalogue = [];

/** Every earthquake since 1900. A link from the page of an earthquake can choose a town. */
export function HistoryScreen() {
  const { near } = useLocalSearchParams<{ near?: string }>();
  const { region } = useSettings();
  const { loaded } = useQuakes();
  if (!loaded) return <Loading />;
  // Another town begins with only that filter.
  return (
    <History key={`${region.id} ${near ?? ""}`} startNear={region.towns.find(({ name }) => name === near) ?? null} />
  );
}

function Loading() {
  const { t, region } = useSettings();
  const layout = useAroundLayout(region, NONE, null);
  return (
    <MapPage
      layout={layout}
      map={<QuakeMap layout={layout} marked={null} view="" fades={false} />}
      top={<Words colour="soft">{t.common.loading}</Words>}
    />
  );
}

function History({ startNear }: { startNear: City | null }) {
  const { t, region, city } = useSettings();
  const { catalogue, isLive, asOf, changedAt: now } = useQuakes().loaded!;
  const open = useOpen();
  const scroller = useRef<ScrollRef>(null);
  // The year of the region, which can begin earlier than here.
  const thisYear = momentOf(now, region.timeZone).year;
  const [filters, setFilters] = useState((): Filters => ({ ...noFilters(thisYear), near: startNear }));
  const [length, setLength] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasChanged, setHasChanged] = useState(false);
  const { near } = filters;

  const found = useMemo(() => applyFilters(catalogue, filters, now, region), [catalogue, filters, now, region]);
  const range = useMemo(() => yearRange(filters, now, region), [filters, now, region]);
  const around = useMemo(() => near && { place: near, city: near, within: NEAR_KM }, [near]);
  const away = useMemo(() => near && new Map(found.map((quake) => [quake.id, distanceKm(near, quake)])), [found, near]);
  const layout = useAroundLayout(region, found, around);
  const update = (changes: Partial<Filters>) => {
    setFilters({ ...filters, ...changes });
    setLength(PAGE);
    // The answer to the filters is the number again.
    setSelectedId(null);
    setHasChanged(true);
  };

  // At first none: the headline is about all of them.
  const position = selectedId === null ? -1 : found.findIndex((quake) => quake.id === selectedId);
  const marked = found[position] ?? null;
  const select = (quake: Earthquake) => setSelectedId(quake.id);
  const step = (by: number) => {
    const next = found[position + by];
    return next && (() => select(next));
  };
  const [earlier, later] = [step(1), step(-1)];
  const view = writeFilters(filters, thisYear);
  const isFiltered = view !== "";
  const result = t.describeResult(found.length, filters, thisYear);
  const shown = Math.min(length, found.length);

  return (
    <MapPage
      scroller={scroller}
      layout={layout}
      map={
        <QuakeMap
          layout={layout}
          marked={marked}
          view={view}
          fades={hasChanged}
          label={near ? appWords[t.lang].mapAround : undefined}
          onSelect={select}
        />
      }
      top={
        <>
          <View accessibilityLiveRegion="polite">
            <Phrases kind="headline" accessibilityRole="header">
              {marked ? t.describeQuake(marked) : result}
            </Phrases>
            <Phrases colour="soft" style={{ marginTop: 14 }}>
              {marked ? t.describeDetails(marked, near ?? city) : t.common.incomplete}
            </Phrases>
          </View>
          {marked && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 24, marginTop: 8 }}>
              <Button isLink onPress={() => open(marked)}>
                {t.common.open}
              </Button>
              <Button isOff={!earlier} onPress={earlier}>
                {t.common.earlier}
              </Button>
              <Button isOff={!later} onPress={later}>
                {t.common.later}
              </Button>
            </View>
          )}
        </>
      }
    >
      {!isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>}
      <View style={{ marginTop: 12 }}>
        <FilterBar filters={filters} thisYear={thisYear} onChange={update} />
        {isFiltered && (
          <Button style={{ alignSelf: "flex-start" }} onPress={() => update(noFilters(thisYear))}>
            {t.history.clear}
          </Button>
        )}
      </View>
      {found.length === 0 ? (
        <Notice title={isFiltered ? t.history.nothing : t.now.nothingListed}>
          {isFiltered ? t.history.nothingText : t.now.nothingListedText}
        </Notice>
      ) : (
        <>
          <MapLegend>
            <TimePlot quakes={found} range={range} marked={marked} view={view} fades={hasChanged} onSelect={select} />
          </MapLegend>
          <QuakeTable
            // Another filter begins with the newest again.
            key={view}
            quakes={found}
            period="all"
            now={now}
            city={null}
            marked={marked}
            away={away ?? undefined}
            title={({ by, isDown }) =>
              by === "when" && isDown
                ? t.history.newestFirst
                : by === "size" && isDown
                  ? t.history.strongestFirst
                  : result
            }
            rows={length}
            onSelect={(quake) => {
              select(quake);
              // The map is above, and it shows what was touched.
              scroller.current?.scrollTo({ y: 0, animated: lasting(1) > 0 });
            }}
          />
          <View style={{ marginTop: 16, gap: 12 }}>
            {shown < found.length && (
              <Button kind="outline" onPress={() => setLength(length + PAGE)}>
                {t.history.showMore(Math.min(PAGE, found.length - shown))}
              </Button>
            )}
            <Words colour="soft">{t.history.shown(shown, found.length)}</Words>
          </View>
        </>
      )}
      <Decades catalogue={catalogue} thisYear={thisYear} />
    </MapPage>
  );
}
