import LocateFixed from "lucide-react-native/icons/locate-fixed";
import { type ReactNode, useMemo, useState } from "react";
import { Linking, View } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { turn } from "../../../src/core/geo.ts";
import {
  findAround,
  type Found,
  inOrder,
  coverageOf,
  isCovered,
  type NearChoice,
  nearestOf,
  ORDERS,
  RADII,
} from "../../../src/core/near.ts";
import { inPeriod, PERIODS } from "../../../src/core/period.ts";
import type { Span } from "../../../src/features/plots/local-layout.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { TownField } from "../parts/field.tsx";
import { Labelled } from "../parts/labelled.tsx";
import { Notice } from "../parts/notice.tsx";
import { Screen } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { LocalPlot } from "../plots/axis-plot.tsx";
import { Depth, DepthLegend } from "../quake/depth.tsx";
import { QuakeDetails } from "../quake/quake-details.tsx";
import { QuakeRow, rowStyles } from "../quake/quake-row.tsx";
import { useSettings, useWords } from "../settings.tsx";
import { appWords } from "../words.ts";
import { useHere } from "./use-here.ts";

const PAGE = 20;
/** Above this the reader should know that the distances are rough. */
const ROUGH_KM = 10;
/** The map shows a little more than the circle. */
const AROUND_CIRCLE = 1.16;

export function NearScreen() {
  const { t, region, city: town, setCity } = useSettings();
  const { outline, towns } = coverageOf(region);
  const { loaded, now } = useQuakes();
  const { here, locate, switchOn, forget } = useHere();
  // The town is "Your city", which the other screens use too.
  const [choice, setChoice] = useState<Omit<NearChoice, "town">>({ radius: 100, period: "1y", order: "newest" });
  const [length, setLength] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasChanged, setHasChanged] = useState(false);
  const { radius, period, order } = choice;

  const point = here.status === "found" ? here.point : null;
  /** The place everything is measured from. The reader's own location has a word instead of a name. */
  const place = useMemo(
    (): City | null =>
      point ? { name: t.near.you, ...point, longitude: turn(point.longitude, region.box.minlongitude) } : town,
    [point, town, t, region],
  );
  // "Your city" can also be a town that is not covered.
  const isFar = place !== null && !isCovered(place, outline);

  const catalogue = loaded?.catalogue;
  const changedAt = loaded?.changedAt ?? now;
  const found = useMemo(
    () => (place && !isFar && catalogue ? findAround(inPeriod(catalogue, period, changedAt), place, radius) : []),
    [place, isFar, catalogue, period, changedAt, radius],
  );
  const quakes = useMemo(() => found.map(({ quake }) => quake), [found]);
  const listed = useMemo(() => inOrder(found, order), [found, order]);
  const span = useMemo((): Span => ({ from: "period", period }), [period]);

  if (!loaded) return <Screen top={<Words colour="soft">{t.common.loading}</Words>} />;

  const latest = found[0];
  const nearest = nearestOf(found);
  const position = Math.max(
    0,
    quakes.findIndex((quake) => quake.id === selectedId),
  );
  const marked = quakes[position];
  function change(changes: Partial<typeof choice>) {
    setChoice({ ...choice, ...changes });
    setLength(PAGE);
    setHasChanged(true);
  }
  const select = (quake: Earthquake) => setSelectedId(quake.id);
  const step = (by: number) => {
    const next = quakes[position + by];
    return next && (() => select(next));
  };

  const name = place && !isFar ? t.town(place.name) : null;
  const wider = RADII.find((each) => each > radius);

  return (
    <Screen
      top={
        <>
          <View accessibilityLiveRegion="polite">
            <Phrases kind="headline" accessibilityRole="header">
              {!name
                ? t.near.ask
                : latest
                  ? t.near.latest(name, t.page.km(latest.km))
                  : t.near.none(name, radius, period)}
            </Phrases>
            <Phrases colour="soft" style={{ marginTop: 14 }}>
              {!name ? t.near.askText : latest ? t.near.what(latest.quake, now) : t.near.noneText}
            </Phrases>
            {latest && nearest && (
              <Phrases colour="soft">
                {found.length === 1
                  ? t.near.onlyOne(period)
                  : nearest === latest
                    ? t.near.alsoNearest(period)
                    : t.near.nearest(nearest.quake, t.page.km(nearest.km), period)}
              </Phrases>
            )}
          </View>
          {name && !latest && wider && (
            <Button
              kind="outline"
              style={{ marginTop: 16, alignSelf: "flex-start" }}
              onPress={() => change({ radius: wider })}
            >
              {t.near.wider(wider)}
            </Button>
          )}
        </>
      }
    >
      {!loaded.isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(loaded.asOf)}</Notice>}
      <View style={{ gap: 12, marginTop: 8, marginBottom: 20, maxWidth: 480 }}>
        <TownField
          label={t.near.town}
          empty={t.common.choose}
          towns={towns}
          town={point ? null : town}
          onChoose={(next) => {
            forget();
            setCity(next?.name ?? null);
            change({});
          }}
        />
        <Button kind="outline" icon={LocateFixed} isWaiting={here.status === "waiting"} onPress={locate}>
          {t.near.locate}
        </Button>
        <Phrases kind="small" colour="soft">
          {t.near.privacy}
        </Phrases>
      </View>
      {(here.status === "refused" || here.status === "off" || here.status === "failed") && (
        <Notice title={t.near.failed}>{appWords[t.lang].noLocation[here.status]}</Notice>
      )}
      {(here.status === "refused" || here.status === "off") && (
        <Button
          kind="outline"
          isLink={here.status === "refused"}
          style={{ marginTop: 16, marginBottom: 20, alignSelf: "flex-start" }}
          onPress={here.status === "off" ? switchOn : () => void Linking.openSettings()}
        >
          {here.status === "off" ? appWords[t.lang].switchOn : t.alerts.settings}
        </Button>
      )}
      {isFar && <Notice title={t.near.far}>{appWords[t.lang].far(t.country)}</Notice>}
      {here.status === "found" && !isFar && here.rough > ROUGH_KM && (
        <Notice title={t.near.rough(Math.round(here.rough))}>{t.near.roughText}</Notice>
      )}

      {name && (
        <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: PLAIN.line, paddingVertical: 16 }}>
          <Labelled text={t.near.radius}>
            <Choice
              label={t.near.radius}
              options={RADII.map((value) => ({ value, label: t.plain(value) }))}
              value={radius}
              onChange={(radius) => change({ radius })}
            />
          </Labelled>
          <Labelled text={t.near.period}>
            <Choice
              label={t.near.period}
              options={PERIODS.map((value) => ({ value, label: t.now.periods[value] }))}
              value={period}
              onChange={(period) => change({ period })}
            />
          </Labelled>
        </View>
      )}

      {place && marked && (
        <>
          <LocalPlot
            quakes={quakes}
            centre={place}
            reach={radius * AROUND_CIRCLE}
            around={radius}
            span={span}
            view={`${place.latitude} ${place.longitude} ${radius} ${period}`}
            label={t.near.map}
            now={changedAt}
            city={place}
            cityLabel={point ? t.near.yourPlace : undefined}
            marked={marked}
            fades={hasChanged}
            onSelect={select}
          />
          <QuakeDetails
            quake={marked}
            title={marked === latest?.quake ? t.now.theLatest : undefined}
            city={place}
            canOpen
            onEarlier={step(1)}
            onLater={step(-1)}
          />
          <DepthLegend />

          <View style={{ marginTop: 32, marginBottom: 16, gap: 12 }}>
            <Phrases kind="list" accessibilityRole="header">
              {t.near.count(found.length, radius, period)}
            </Phrases>
            <Choice
              label={t.history.order}
              options={ORDERS.map((value) => ({ value, label: t.near.orders[value] }))}
              value={order}
              onChange={(order) => change({ order })}
            />
          </View>
          <AlertsLink />
          <View style={{ height: 16 }} />
          {listed.slice(0, length).map((each) => (
            <Row key={each.quake.id} {...each} />
          ))}
          <View style={{ borderTopWidth: 1, borderTopColor: PLAIN.line, paddingTop: 20, gap: 12 }}>
            {length < found.length && (
              <Button kind="outline" onPress={() => setLength(length + PAGE)}>
                {t.history.showMore(Math.min(PAGE, found.length - length))}
              </Button>
            )}
            <Phrases kind="small" colour="soft">
              {period === "all" ? t.common.incomplete : t.now.mostly}
            </Phrases>
          </View>
        </>
      )}
    </Screen>
  );
}

/** The distance is what people look for here, so it is as large as the magnitude. */
function Row({ quake, km }: Found) {
  const t = useWords();
  const day = t.formatDay(quake.time);
  return (
    <QuakeRow
      quake={quake}
      details={[`${t.page.km(km)} ${t.near.away}`, day, t.depthOf(quake.depth)]}
      side={
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
          <Words kind="list">{t.number(Math.round(km))}</Words>
          <Words kind="small" colour="soft">
            {t.near.km}
          </Words>
        </View>
      }
    >
      <View style={rowStyles.facts}>
        <Words kind="small" colour="soft">
          {day}
        </Words>
        <Depth depth={quake.depth} isSmall />
      </View>
    </QuakeRow>
  );
}
