import { useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { findHeadline, type Headline as HeadlineData } from "../../../src/core/headline.ts";
import { firstPeriod, inPeriod, type Period, PERIODS } from "../../../src/core/period.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { Notice } from "../parts/notice.tsx";
import type { ScrollRef } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { Underground } from "../parts/underground.tsx";
import { DepthPlot } from "../plots/depth-plots.tsx";
import { useOpen } from "../quake/use-open.ts";
import { SafetyLink } from "../safety/safety-link.tsx";
import { useSettings } from "../settings.tsx";
import { lasting } from "../still.ts";
import { Headline } from "./headline.tsx";
import { useMapLayout } from "./map-layout.ts";
import { MapLegend } from "./map-legend.tsx";
import { MapPage } from "./map-page.tsx";
import { QuakeMap } from "./quake-map.tsx";
import { QuakeTable } from "./quake-table.tsx";
import { YourCity } from "./your-city.tsx";

const NONE: Catalogue = [];

export function NowScreen() {
  const { t, region } = useSettings();
  const { loaded, now } = useQuakes();
  const catalogue = loaded?.catalogue;
  const headline = useMemo(() => catalogue && findHeadline(catalogue, now), [catalogue, now]);

  if (loaded && loaded.catalogue.length === 0) {
    return (
      <Waiting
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
      </Waiting>
    );
  }
  if (!loaded || !headline) return <Waiting top={<Words colour="soft">{t.common.loading}</Words>} />;
  // Another country begins with its own period.
  return <Shown key={region.id} loaded={loaded} headline={headline} />;
}

/** The empty map, while there is nothing to show on it. */
function Waiting({ top, children }: { top: React.ReactNode; children?: React.ReactNode }) {
  const { region, city } = useSettings();
  const layout = useMapLayout(region, NONE, city);
  return (
    <MapPage layout={layout} map={<QuakeMap layout={layout} marked={null} view="" fades={false} />} top={top}>
      {children}
    </MapPage>
  );
}

type ShownProps = { loaded: NonNullable<ReturnType<typeof useQuakes>["loaded"]>; headline: HeadlineData };

/** The map, the answer and the table share one selection and one period. */
function Shown({ loaded, headline }: ShownProps) {
  const { t, region, city } = useSettings();
  const { now, refresh } = useQuakes();
  const router = useRouter();
  const open = useOpen();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollRef>(null);
  const { catalogue, changedAt, isLive, asOf } = loaded;
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [period, setPeriod] = useState<Period>(() => firstPeriod(catalogue, changedAt, true));
  const [hasChanged, setHasChanged] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const shown = useMemo(() => inPeriod(catalogue, period, changedAt), [catalogue, period, changedAt]);
  const layout = useMapLayout(region, shown, city);

  // Without a choice, or when the choice is outside the period, the earthquake of the headline is selected.
  const indexOf = (id: string | null) => shown.findIndex((quake) => quake.id === id);
  const chosen = indexOf(selectedId);
  const position = chosen >= 0 ? chosen : indexOf(headline.quake.id);
  const marked = shown[position] ?? headline.quake;
  const isHeadline = marked.id === headline.quake.id;
  const isAlarm = headline.isStrong && isHeadline;
  const select = useCallback((quake: Earthquake) => setSelectedId(quake.id), []);
  const step = (by: number) => {
    const next = shown[position + by];
    return next && (() => select(next));
  };
  const [earlier, later] = [step(1), step(-1)];

  return (
    <MapPage
      scroller={scroller}
      layout={layout}
      map={<QuakeMap layout={layout} marked={marked} view={period} fades={hasChanged} onSelect={select} />}
      isAlarm={isAlarm}
      top={
        <>
          {isHeadline ? (
            <Headline headline={headline} now={now} note={isLive ? t.now.checked(asOf, now) : null} />
          ) : (
            <View accessibilityLiveRegion="polite">
              <Phrases kind="headline" accessibilityRole="header">
                {t.describeQuake(marked)}
              </Phrases>
              <Phrases colour="soft" style={{ marginTop: 14 }}>
                {t.describeDetails(marked, city)}
              </Phrases>
            </View>
          )}
          {isAlarm && <SafetyLink />}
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
          <YourCity quake={marked} />
          <AlertsLink />
        </>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          tintColor={PLAIN.page}
          colors={[PLAIN.ink]}
          progressViewOffset={insets.top}
          onRefresh={() => {
            setIsRefreshing(true);
            void refresh().finally(() => setIsRefreshing(false));
          }}
        />
      }
    >
      {!isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(asOf)}</Notice>}
      {loaded.gapSince && <Notice title={t.common.gap}>{t.common.gapSince(loaded.gapSince)}</Notice>}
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
      <MapLegend />
      {shown.length > 0 && (
        <QuakeTable
          {...{ quakes: shown, period, now, city, marked }}
          onSelect={(quake) => {
            select(quake);
            // The map is above, and it shows what was touched.
            scroller.current?.scrollTo({ y: 0, animated: lasting(1) > 0 });
          }}
        />
      )}
      <Button kind="outline" isLink style={{ marginTop: 24 }} onPress={() => router.navigate("/history")}>
        {t.now.searchAll}
      </Button>
      {region.under && (
        <Underground>
          <Phrases kind="headline" accessibilityRole="header">
            {t.now.under}
          </Phrases>
          <Phrases colour="soft" style={{ marginTop: 10, marginBottom: 16 }}>
            {t.now.underText ?? ""}
          </Phrases>
          <DepthPlot {...{ quakes: shown, city, marked, view: period }} fades={hasChanged} onSelect={select} />
          <Phrases kind="small" colour="soft" style={{ marginTop: 16 }}>
            {t.now.underNote}
          </Phrases>
        </Underground>
      )}
      <Phrases kind="small" colour="soft" style={{ marginTop: 24 }}>
        {t.site.footer}
      </Phrases>
    </MapPage>
  );
}
