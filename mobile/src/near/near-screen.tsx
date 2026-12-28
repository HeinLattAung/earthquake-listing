import LocateFixed from "lucide-react-native/icons/locate-fixed";
import { useMemo, useRef, useState } from "react";
import { Linking, View } from "react-native";
import type { City } from "../../../src/core/cities.ts";
import type { Catalogue } from "../../../src/core/catalogue.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import { turn } from "../../../src/core/geo.ts";
import { findAround, coverageOf, isCovered, type NearChoice, nearestOf, RADII } from "../../../src/core/near.ts";
import { inPeriod, PERIODS } from "../../../src/core/period.ts";
import { AlertsLink } from "../alerts/alerts-link.tsx";
import { PLAIN } from "../colours.ts";
import { useQuakes } from "../data/use-quakes.tsx";
import { Button } from "../parts/button.tsx";
import { Choice } from "../parts/choice.tsx";
import { TownField } from "../parts/field.tsx";
import { Labelled } from "../parts/labelled.tsx";
import { Notice } from "../parts/notice.tsx";
import type { ScrollRef } from "../parts/screen.tsx";
import { Phrases, Words } from "../parts/text.tsx";
import { useAroundLayout } from "../now/map-layout.ts";
import { MapLegend } from "../now/map-legend.tsx";
import { MapPage } from "../now/map-page.tsx";
import { QuakeMap } from "../now/quake-map.tsx";
import { QuakeTable } from "../now/quake-table.tsx";
import { useOpen } from "../quake/use-open.ts";
import { useSettings } from "../settings.tsx";
import { lasting } from "../still.ts";
import { appWords } from "../words.ts";
import { useHere } from "./use-here.ts";

const PAGE = 20;
/** Above this the reader should know that the distances are rough. */
const ROUGH_KM = 10;
const NONE: Catalogue = [];

/** The surroundings of a town or of the reader. Until there is a place, the map shows the whole country. */
export function NearScreen() {
  const { t, region, city: town, setCity } = useSettings();
  const { outline, towns } = coverageOf(region);
  const { loaded, now } = useQuakes();
  const { here, locate, switchOn, forget } = useHere();
  const open = useOpen();
  const scroller = useRef<ScrollRef>(null);
  // The town is "Your city", which the other screens use too.
  const [choice, setChoice] = useState<Pick<NearChoice, "radius" | "period">>({ radius: 100, period: "1y" });
  const [length, setLength] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasChanged, setHasChanged] = useState(false);
  const { radius, period } = choice;

  const point = here.status === "found" ? here.point : null;
  /** The place everything is measured from. The reader's own location has a word instead of a name. */
  const place = useMemo(
    (): City | null =>
      point ? { name: t.near.you, ...point, longitude: turn(point.longitude, region.box.minlongitude) } : town,
    [point, town, t, region],
  );
  // "Your city" can also be a town that is not covered.
  const isFar = place !== null && !isCovered(place, outline);
  const centre = isFar ? null : place;

  const catalogue = loaded?.catalogue ?? NONE;
  const changedAt = loaded?.changedAt ?? now;
  const listed = useMemo(() => inPeriod(catalogue, period, changedAt), [catalogue, period, changedAt]);
  const found = useMemo(() => (centre ? findAround(listed, centre, radius) : []), [listed, centre, radius]);
  const quakes = useMemo(() => found.map(({ quake }) => quake), [found]);
  const away = useMemo(() => new Map(found.map(({ quake, km }) => [quake.id, km])), [found]);
  const around = useMemo(
    () => centre && { place: centre, city: centre, label: point ? t.near.yourPlace : undefined, within: radius },
    [centre, point, radius, t],
  );
  const layout = useAroundLayout(region, centre ? quakes : listed, around);

  const latest = found[0];
  const nearest = nearestOf(found);
  const position = Math.max(
    0,
    quakes.findIndex((quake) => quake.id === selectedId),
  );
  const marked = quakes[position] ?? null;
  const isLatest = marked === (latest?.quake ?? null);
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
  const [earlier, later] = [step(1), step(-1)];
  const goUp = () => scroller.current?.scrollTo({ y: 0, animated: lasting(1) > 0 });

  const name = centre && t.town(centre.name);
  const wider = RADII.find((each) => each > radius);

  if (!loaded) {
    return (
      <MapPage
        layout={layout}
        map={<QuakeMap layout={layout} marked={null} view="" fades={false} />}
        top={<Words colour="soft">{t.common.loading}</Words>}
      />
    );
  }
  return (
    <MapPage
      scroller={scroller}
      layout={layout}
      map={
        <QuakeMap
          layout={layout}
          marked={marked}
          view={`${centre?.latitude} ${centre?.longitude} ${radius} ${period}`}
          fades={hasChanged}
          label={appWords[t.lang].mapAround}
          onSelect={centre ? select : undefined}
        />
      }
      top={
        <>
          <View accessibilityLiveRegion="polite">
            {name && marked && !isLatest ? (
              <>
                <Phrases kind="headline" accessibilityRole="header">
                  {t.describeQuake(marked)}
                </Phrases>
                <Phrases colour="soft" style={{ marginTop: 14 }}>
                  {t.describeDetails(marked, centre)}
                </Phrases>
              </>
            ) : (
              <>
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
              </>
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
      {!loaded.isLive && <Notice title={t.common.notLive}>{t.common.listSavedOn(loaded.asOf)}</Notice>}
      <View style={{ gap: 12, marginTop: 8, marginBottom: 20, maxWidth: 480 }}>
        <TownField
          label={t.near.town}
          empty={t.common.choose}
          towns={towns}
          town={point ? null : town}
          onChoose={(next) => {
            forget();
            setSelectedId(null);
            setCity(next?.name ?? null);
            change({});
          }}
        />
        <Button
          kind="outline"
          icon={LocateFixed}
          isWaiting={here.status === "waiting"}
          onPress={() => {
            setSelectedId(null);
            locate();
          }}
        >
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

      {marked && (
        <>
          <MapLegend />
          <QuakeTable
            {...{ quakes, period, now, marked, away }}
            city={null}
            title={t.near.count(found.length, radius, period)}
            rows={length}
            onSelect={(quake) => {
              select(quake);
              // The map is above, and it shows what was touched.
              goUp();
            }}
          />
          {length < found.length && (
            <Button kind="outline" style={{ marginTop: 16 }} onPress={() => setLength(length + PAGE)}>
              {t.history.showMore(Math.min(PAGE, found.length - length))}
            </Button>
          )}
          <Phrases kind="small" colour="soft" style={{ marginTop: 16, marginBottom: 8 }}>
            {period === "all" ? t.common.incomplete : t.now.mostly}
          </Phrases>
          <AlertsLink />
        </>
      )}
    </MapPage>
  );
}
