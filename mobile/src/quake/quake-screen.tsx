import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Linking, Share, StyleSheet, View } from "react-native";
import { strongest } from "../../../src/core/catalogue.ts";
import { DAY, type Earthquake } from "../../../src/core/earthquake.ts";
import { nearestTown } from "../../../src/core/find-towns.ts";
import { isAlarming } from "../../../src/core/headline.ts";
import { findGroup, nearby } from "../../../src/core/surroundings.ts";
import { askNewId } from "../../../src/data/new-id.ts";
import { SERVICES } from "../../../src/data/services.ts";
import { quakePath } from "../../../src/features/earthquake/quake-path.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { QuakeList } from "../now/quake-list.tsx";
import { YourCity } from "../now/your-city.tsx";
import { Button } from "../parts/button.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { SafetyLink } from "../safety/safety-link.tsx";
import { useSettings } from "../settings.tsx";
import { SITE } from "../site.ts";
import { CityDistances } from "./city-distances.tsx";
import { Facts } from "./facts.tsx";
import { SurroundingsView } from "./surroundings-view.tsx";

const ROWS = 6;
/** Fresh memories are the useful ones. */
const FEEL_REPORTS_FOR = 30 * DAY;

/** The page of one earthquake. */
export function QuakeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useSettings();
  const { loaded } = useQuakes();
  const quake = useMemo(() => loaded?.catalogue.find((other) => other.id === id), [loaded?.catalogue, id]);

  if (!loaded) return <Screen isPage top={<Words colour="soft">{t.common.loading}</Words>} />;
  // Another earthquake starts with its own selection.
  return quake ? <Page key={id} quake={quake} /> : <Missing key={id} id={id} />;
}

function Page({ quake }: { quake: Earthquake }) {
  const { t, region, city } = useSettings();
  const { loaded, now } = useQuakes();
  const router = useRouter();
  const { catalogue, isLive, asOf, changedAt } = loaded!;
  const isAlarm = isAlarming(quake, now);
  const { around, group, followers } = useMemo(() => {
    const group = findGroup(catalogue, quake);
    return { around: nearby(catalogue, quake), group, followers: group?.main.id === quake.id ? group.after : [] };
  }, [catalogue, quake]);
  const others = useMemo(
    () => strongest(followers.length > 0 ? followers : around.filter(({ id }) => id !== quake.id), ROWS),
    [followers, around, quake],
  );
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
  const listTitle = followers.length > 0 ? t.page.strongestFollowed : t.page.strongestNearby;

  return (
    <Screen
      isPage
      isAlarm={isAlarm}
      top={
        <>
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
      <SurroundingsView centre={quake} around={around} followers={followers} city={city} now={changedAt} />
      {others.length > 0 ? (
        <QuakeList title={listTitle} quakes={others} city={null} />
      ) : (
        <View style={{ marginTop: 32 }}>
          <Phrases kind="list" accessibilityRole="header">
            {listTitle}
          </Phrases>
          <Notice title={t.page.noOther} />
        </View>
      )}
      <CityDistances quake={quake} city={city} />
      {town && (
        <Button
          isLink
          style={{ marginTop: 12 }}
          // On top of this page, so that going back returns to it.
          onPress={() => router.push({ pathname: "/history", params: { near: town.name } })}
        >
          {t.page.allNear(t.town(town.name))}
        </Button>
      )}
    </Screen>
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

  if (!isSure) return <Screen isPage top={<Words colour="soft">{t.common.loading}</Words>} />;
  return (
    <Screen
      isPage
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
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 28,
    marginTop: 16,
    marginBottom: 24,
  },
});
