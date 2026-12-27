import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, View } from "react-native";
import { type Catalogue, strongest } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { findHeadline, type Headline as HeadlineData } from "../../../src/core/headline.ts";
import { firstPeriod, inPeriod, type Period, PERIODS } from "../../../src/core/period.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { Underground } from "../parts/underground.tsx";
import { AxisPlot } from "../plots/axis-plot.tsx";
import { DepthPlot } from "../plots/depth-plots.tsx";
import { DepthLegend } from "../quake/depth.tsx";
import { QuakeDetails } from "../quake/quake-details.tsx";
import { SafetyLink } from "../safety/safety-link.tsx";
import { useSettings } from "../settings.tsx";
import { Headline } from "./headline.tsx";
import { QuakeList, QuakeListLoading } from "./quake-list.tsx";
import { YourCity } from "./your-city.tsx";

const ROWS = 6;

export function NowScreen() {
  const { t, region, city } = useSettings();
  const { loaded, now, refresh } = useQuakes();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const catalogue = loaded?.catalogue;
  const headline = useMemo(() => catalogue && findHeadline(catalogue, now), [catalogue, now]);

  if (loaded && loaded.catalogue.length === 0) {
    return (
      <Screen
        top={
          <>
            <Phrases kind="headline" accessibilityRole="header">
              {t.now.nothingListed}
            </Phrases>
            <Phrases colour="soft" style={{ marginTop: 14 }}>
              {t.now.nothingListedText}
            </Phrases>
          </>
        }
      >
        {!loaded.isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(loaded.asOf)}</Notice>}
      </Screen>
    );
  }
  if (!loaded || !headline) {
    return (
      <Screen top={<Words colour="soft">{t.common.loading}</Words>}>
        <QuakeListLoading title={t.now.latestList} />
      </Screen>
    );
  }
  const { isLive, asOf } = loaded;
  return (
    <Screen
      isAlarm={headline.isStrong}
      top={
        <>
          <Headline headline={headline} now={now} note={isLive ? t.now.checked(asOf, now) : null} />
          {headline.isStrong && <SafetyLink />}
          <YourCity quake={headline.quake} />
          <AlertsLink />
        </>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          tintColor={headline.isStrong ? PLAIN.page : PLAIN.ink}
          onRefresh={() => {
            setIsRefreshing(true);
            void refresh().finally(() => setIsRefreshing(false));
          }}
        />
      }
    >
      {!isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>}
      {loaded.gapSince && <Notice title={t.common.gap}>{t.common.gapSince(loaded.gapSince)}</Notice>}
      {/* Another country begins with its own period. */}
      <Pictures key={region.id} {...loaded} headline={headline} city={city} />
      <View style={{ marginTop: 24, borderTopWidth: 1, borderTopColor: PLAIN.line, paddingTop: 24 }}>
        <Phrases kind="small" colour="soft">
          {t.site.footer}
        </Phrases>
      </View>
    </Screen>
  );
}

type PicturesProps = {
  catalogue: Catalogue;
  changedAt: number;
  arrived: Earthquake | null;
  headline: HeadlineData;
  city: City | null;
};

/** The pictures and the lists show the same period. */
function Pictures({ catalogue, changedAt, arrived, headline, city }: PicturesProps) {
  const { t, region } = useSettings();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>(() => firstPeriod(catalogue, changedAt, true));
  const [hasChanged, setHasChanged] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shown = useMemo(() => inPeriod(catalogue, period, changedAt), [catalogue, period, changedAt]);
  const strong = useMemo(() => strongest(shown, ROWS), [shown]);

  // Without a choice, or when the choice is outside the period, the earthquake of the headline is selected.
  const indexOf = (id: string | null) => shown.findIndex((quake) => quake.id === id);
  const chosen = indexOf(selectedId);
  const position = chosen >= 0 ? chosen : indexOf(headline.quake.id);
  const marked = shown[position] ?? headline.quake;
  const select = useCallback((quake: Earthquake) => setSelectedId(quake.id), []);
  const step = (by: number) => {
    const next = shown[position + by];
    return next && (() => select(next));
  };
  const plot = { quakes: shown, city, marked, fades: hasChanged, onSelect: select };
  const lead = headline.since.length === 0 ? t.now.theLatest : t.now.strongestThisWeek;

  return (
    <>
      <View accessibilityLiveRegion="polite" style={{ marginTop: 20, marginBottom: 12 }}>
        <Phrases kind="list" accessibilityRole="header">
          {t.now.count(shown.length, period)}
        </Phrases>
        <Phrases kind="small" colour="soft" style={{ marginTop: 2 }}>
          {period === "all" ? t.common.incomplete : t.now.mostly}
        </Phrases>
      </View>
      <Choice
        label={t.now.periodShown}
        options={PERIODS.map((value) => ({ value, label: t.now.periods[value] }))}
        value={period}
        onChange={(next) => {
          setPeriod(next);
          setHasChanged(true);
        }}
      />
      <View style={{ height: 16 }} />
      <AxisPlot {...plot} period={period} now={changedAt} arrived={arrived} />
      <QuakeDetails
        quake={marked}
        title={marked.id === headline.quake.id ? lead : undefined}
        city={city}
        canOpen
        onEarlier={step(1)}
        onLater={step(-1)}
      />
      <DepthLegend />
      {region.under && (
        <Underground>
          <Phrases kind="headline" accessibilityRole="header">
            {t.now.under}
          </Phrases>
          <Phrases colour="soft" style={{ marginTop: 10, marginBottom: 16 }}>
            {t.now.underText ?? ""}
          </Phrases>
          <DepthPlot {...plot} view={period} />
          <Phrases kind="small" colour="soft" style={{ marginTop: 16 }}>
            {t.now.underNote}
          </Phrases>
        </Underground>
      )}
      {shown.length > 0 && (
        <>
          <QuakeList title={t.now.latestList} quakes={shown.slice(0, ROWS)} city={city} />
          <QuakeList title={t.now.strongestList(period)} quakes={strong} city={city} />
        </>
      )}
      <Button kind="outline" isLink style={{ marginTop: 24 }} onPress={() => router.navigate("/history")}>
        {t.now.searchAll}
      </Button>
    </>
  );
}
