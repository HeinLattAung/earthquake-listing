import { useLocalSearchParams, useRouter } from "expo-router";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Share2 from "lucide-react-native/icons/share-2";
import { useEffect, useMemo, useRef, useState } from "react";
import { Linking, Pressable, Share, StyleSheet, View } from "react-native";
import { DAY, type Earthquake } from "../../../src/core/earthquake.ts";
import { nearestTown } from "../../../src/core/find-towns.ts";
import { distanceKm } from "../../../src/core/geo.ts";
import { isAlarming } from "../../../src/core/headline.ts";
import { periodStart } from "../../../src/core/period.ts";
import { findGroup, FOLLOWED_FOR, nearby, NEARBY_KM } from "../../../src/core/surroundings.ts";
import { askNewId } from "../../../src/data/new-id.ts";
import { SERVICES } from "../../../src/data/services.ts";
import { quakePath } from "../../../src/features/earthquake/quake-path.ts";
import { ColoursContext, PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { useAroundLayout } from "../now/map-layout.ts";
import { MapLegend } from "../now/map-legend.tsx";
import { MapPage } from "../now/map-page.tsx";
import { QuakeMap } from "../now/quake-map.tsx";
import { Ball, QuakeTable } from "../now/quake-table.tsx";
import { YourCity } from "../now/your-city.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen, type ScrollRef } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { Underground } from "../parts/underground.tsx";
import { SectionPlot } from "../plots/depth-plots.tsx";
import { TimePlot } from "../plots/time-plot.tsx";
import { SafetyLink } from "../safety/safety-link.tsx";
import { useSettings } from "../settings.tsx";
import { SITE } from "../site.ts";
import { lasting } from "../still.ts";
import { appWords } from "../words.ts";
import { CityDistances } from "./city-distances.tsx";
import { Facts } from "./facts.tsx";
import { useOpen } from "./use-open.ts";

const ROWS = 6;
/** Fresh memories are the useful ones. */
const FEEL_REPORTS_FOR = 30 * DAY;

/** The page of one earthquake. */
export function QuakeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useSettings();
  const { loaded } = useQuakes();
  const quake = useMemo(() => loaded?.catalogue.find((other) => other.id === id), [loaded?.catalogue, id]);

  if (!loaded) return <Screen isPage isDeep top={<Words colour="soft">{t.common.loading}</Words>} />;
  // Another earthquake starts with its own selection.
  return quake ? <Page key={id} quake={quake} /> : <Missing key={id} id={id} />;
}

function Page({ quake }: { quake: Earthquake }) {
  const { t, region, city } = useSettings();
  const { loaded, now } = useQuakes();
  const router = useRouter();
  const open = useOpen();
  const scroller = useRef<ScrollRef>(null);
  const { catalogue, isLive, asOf, changedAt } = loaded!;
  const isAlarm = isAlarming(quake, now);
  const { around, group, followers } = useMemo(() => {
    const group = findGroup(catalogue, quake);
    return { around: nearby(catalogue, quake), group, followers: group?.main.id === quake.id ? group.after : [] };
  }, [catalogue, quake]);

  // The map, the timeline, the table and the cut through the ground share one list and one selection.
  const until = Math.min(changedAt, quake.time + FOLLOWED_FOR);
  const after = useMemo(() => {
    const ids = new Set([quake.id, ...followers.map(({ id }) => id)]);
    return around.filter((other) => ids.has(other.id) && other.time <= until);
  }, [around, quake, followers, until]);
  const canFollow = after.length > 1;
  const [wanted, setWanted] = useState<"after" | "1900" | null>(null);
  // Until the reader chooses, the first earthquake that follows changes the view.
  const view = canFollow ? (wanted ?? "after") : "1900";
  const quakes = view === "after" ? after : around;
  const range = useMemo(
    () =>
      view === "after" ? { start: quake.time, end: until } : { start: periodStart("all", changedAt), end: changedAt },
    [view, quake, until, changedAt],
  );
  const [selectedId, setSelectedId] = useState(quake.id);
  const marked = quakes.find(({ id }) => id === selectedId) ?? quake;
  const isOther = marked.id !== quake.id;
  const select = (other: Earthquake) => setSelectedId(other.id);
  const picture = { quakes, marked, view, fades: wanted !== null, onSelect: select };

  const others = useMemo(() => quakes.filter(({ id }) => id !== quake.id), [quakes, quake]);
  const away = useMemo(() => new Map(others.map((other) => [other.id, distanceKm(quake, other)])), [others, quake]);
  const middle = useMemo(() => ({ place: quake, city, within: NEARBY_KM }), [quake, city]);
  const layout = useAroundLayout(region, quakes, middle);
  const listTitle = view === "after" ? t.page.strongestFollowed : t.page.strongestNearby;
  const count =
    view === "after"
      ? t.page.followed(after.length - 1, until === quake.time + FOLLOWED_FOR)
      : t.page.hereSince1900(around.length);

  const position =
    quake.zone === "offshore"
      ? t.page.position.offshore
      : quake.nearBorder
        ? t.page.position.border
        : quake.zone === "abroad"
          ? t.page.position.abroad
          : null;
  const town = nearestTown(region.towns, quake);
  const usgs = `https://earthquake.usgs.gov/earthquakes/eventpage/${quake.id}`;

  return (
    <MapPage
      isPage
      isAlarm={isAlarm}
      scroller={scroller}
      layout={layout}
      map={<QuakeMap {...picture} own={quake} layout={layout} label={appWords[t.lang].mapAround} />}
      top={
        <>
          {isOther && <Selected quake={marked} onOpen={() => open(marked)} />}
          <Phrases kind={isAlarm ? "headlineStrong" : "headline"} accessibilityRole="header">
            {t.describeQuake(quake)}
          </Phrases>
          <Phrases kind={isAlarm ? "leadStrong" : "text"} colour="soft" style={{ marginTop: 14 }}>
            {[t.page.when(quake.time, t.timeAgo(quake.time, now)), position].filter(Boolean).join(" ")}
          </Phrases>
          {isAlarm && <SafetyLink />}
          <YourCity quake={quake} />
        </>
      }
    >
      {!isLive && <Notice title={t.common.notLive}>{t.page.savedOn(asOf)}</Notice>}
      <View style={styles.actions}>
        <Button
          kind="outline"
          icon={Share2}
          onPress={() => {
            const url = SITE + quakePath(t, quake);
            // Closing the share menu is not a failure.
            Share.share({ message: `${t.describeQuake(quake)}\n${url}` }).catch(() => {});
          }}
        >
          {t.page.share}
        </Button>
        {quake.source ? (
          <Button isLink onPress={() => void Linking.openURL(SERVICES[quake.source!].page(quake))}>
            {t.page.moreAtService}
          </Button>
        ) : (
          <>
            {quake.time > now - FEEL_REPORTS_FOR && (
              <Button isLink onPress={() => void Linking.openURL(`${usgs}/tellus`)}>
                {t.page.tellUsgs}
              </Button>
            )}
            <Button isLink onPress={() => void Linking.openURL(usgs)}>
              {t.page.moreAtUsgs}
            </Button>
          </>
        )}
      </View>
      <Facts quake={quake} around={around} group={group} />

      <View style={{ marginTop: 28, marginBottom: canFollow ? 12 : 0 }}>
        <Phrases kind="headline" accessibilityRole="header">
          {count}
        </Phrases>
        <Phrases kind="small" colour="soft" style={{ marginTop: 6 }}>
          {view === "after" ? t.page.rule : t.page.within}
        </Phrases>
      </View>
      {canFollow && (
        <Choice
          label={t.page.shown}
          options={[
            { value: "after", label: t.page.whatFollowed },
            { value: "1900", label: t.common.since1900 },
          ]}
          value={view}
          onChange={setWanted}
        />
      )}
      <MapLegend>
        <TimePlot {...picture} range={range} isCounted={view === "after"} onOpen={isOther ? open : undefined} />
      </MapLegend>
      {others.length > 0 ? (
        <QuakeTable
          key={view}
          quakes={others}
          period="all"
          now={now}
          city={null}
          marked={marked}
          away={away}
          first={{ by: "size", isDown: true }}
          title={({ by, isDown }) => (by === "size" && isDown ? listTitle : count)}
          rows={ROWS}
          onSelect={(other) => {
            select(other);
            // The map is above, and it shows what was touched.
            scroller.current?.scrollTo({ y: 0, animated: lasting(1) > 0 });
          }}
        />
      ) : (
        <View style={{ marginTop: 32 }}>
          <Phrases kind="list" accessibilityRole="header">
            {listTitle}
          </Phrases>
          <Notice title={t.page.noOther} />
        </View>
      )}
      <Underground>
        <Phrases kind="headline" accessibilityRole="header">
          {t.page.below}
        </Phrases>
        <Phrases colour="soft" style={{ marginTop: 10, marginBottom: 20 }}>
          {t.page.belowText}
        </Phrases>
        <SectionPlot {...picture} centre={quake} city={city} />
      </Underground>
      <CityDistances quake={quake} city={city} />
      {town && (
        <Button
          kind="outline"
          isLink
          style={{ marginTop: 20 }}
          // On top of this page, so that going back returns to it.
          onPress={() => router.push({ pathname: "/history", params: { near: town.name } })}
        >
          {t.page.allNear(t.town(town.name))}
        </Button>
      )}
    </MapPage>
  );
}

/** Another earthquake that was touched. The page stays about its own one, and this leads to the other. */
function Selected({ quake, onOpen }: { quake: Earthquake; onOpen: () => void }) {
  const { t } = useSettings();
  const day = t.formatDay(quake.time);
  return (
    <ColoursContext value={PLAIN}>
      <Pressable
        accessibilityRole="link"
        accessibilityLiveRegion="polite"
        accessibilityLanguage={t.lang}
        accessibilityLabel={`${t.describeQuake(quake)}. ${day}. ${t.common.open}`}
        onPress={onOpen}
        style={({ pressed }) => [styles.selected, pressed && { backgroundColor: PLAIN.press }]}
      >
        <Ball quake={quake} />
        <View style={{ flex: 1 }}>
          <Phrases kind="strong">{t.place(quake.place)}</Phrases>
          <Words kind="small" colour="soft">
            {day}
          </Words>
        </View>
        <ChevronRight size={22} color={PLAIN.ink} />
      </Pressable>
    </ColoursContext>
  );
}

/** Often it only has a new id, because another network measured it better. */
function Missing({ id }: { id: string }) {
  const { t, list } = useSettings();
  const { loaded, refresh } = useQuakes();
  const router = useRouter();
  const [isSure, setIsSure] = useState(false);
  const { catalogue, isLive } = loaded!;

  useEffect(() => {
    let isCurrent = true;
    const same = list.findRenamed(catalogue, id);
    if (same) return router.setParams({ id: same.id });
    void askNewId(id).then((newId) => {
      if (!isCurrent) return;
      if (newId && catalogue.some((other) => other.id === newId)) router.setParams({ id: newId });
      else setIsSure(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [id, list, catalogue, router]);

  if (!isSure) return <Screen isPage isDeep top={<Words colour="soft">{t.common.loading}</Words>} />;
  return (
    <Screen
      isPage
      isDeep
      top={
        <>
          <Phrases kind="headline" accessibilityRole="header">
            {isLive ? t.missing.quake : t.missing.notNow}
          </Phrases>
          <Phrases colour="soft" style={{ marginTop: 14 }}>
            {isLive ? t.missing.quakeText : t.missing.notNowText}
          </Phrases>
        </>
      }
    >
      <View style={styles.actions}>
        {!isLive && (
          <Button kind="outline" onPress={() => void refresh()}>
            {t.common.tryAgain}
          </Button>
        )}
        <Button isLink onPress={() => router.dismissTo("/")}>
          {t.missing.toLatest}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  selected: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    marginBottom: 20,
    padding: 10,
    borderRadius: 16,
    backgroundColor: PLAIN.selected,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 28,
    marginTop: 16,
    marginBottom: 24,
  },
});
