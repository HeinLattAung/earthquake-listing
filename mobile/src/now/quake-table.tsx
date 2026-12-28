import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { type Catalogue, strongest } from "../../../src/core/catalogue.ts";
import type { City } from "../../../src/core/cities.ts";
import type { Earthquake } from "../../../src/core/earthquake.ts";
import type { Period } from "../../../src/core/period.ts";
import { momentOf } from "../../../src/core/time.ts";
import { colourOf } from "../../../src/features/plots/plot.ts";
import { ColoursContext, PLAIN, SEA } from "../colours.ts";
import { Phrases, useScale, Words } from "../parts/text.tsx";
import { useRegion, useWords } from "../settings.tsx";
import { appWords } from "../words.ts";

const ROWS = 12;
type Column = "size" | "depth" | "away" | "when";
/** `isDown`: the largest, deepest or newest first. */
type Sort = { by: Column; isDown: boolean };
/** Kilometres from the chosen place, by the id of the earthquake. */
type Away = ReadonlyMap<string, number>;
/** The first touch gives the more useful end. */
const FIRST: Record<Column, boolean> = { size: true, depth: false, away: false, when: true };

/** The first rows of the whole period, not only of the latest ones: "Size" really gives the strongest. */
export function sortQuakes(quakes: Catalogue, { by, isDown }: Sort, rows = ROWS, away?: Away): Earthquake[] {
  if (by === "when") return isDown ? quakes.slice(0, rows) : quakes.slice(-rows).reverse();
  if (by === "size") {
    if (isDown) return strongest(quakes, rows);
    return quakes.toSorted((a, b) => a.magnitude - b.magnitude).slice(0, rows);
  }
  if (by === "away") {
    const km = (quake: Earthquake) => away?.get(quake.id) ?? 0;
    return quakes.toSorted((a, b) => (km(a) - km(b)) * (isDown ? -1 : 1)).slice(0, rows);
  }
  const known = quakes.filter(({ depth }) => depth !== null);
  return known.toSorted((a, b) => (a.depth! - b.depth!) * (isDown ? -1 : 1)).slice(0, rows);
}

type QuakeTableProps = {
  quakes: Catalogue;
  period: Period;
  now: number;
  city: City | null;
  marked: Earthquake | null;
  onSelect: (quake: Earthquake) => void;
  /** Shown instead of the depth, which the colour still tells. */
  away?: Away;
  /** Instead of "Latest" and "Strongest", which are about a period. */
  title?: string | ((sort: Sort) => string);
  rows?: number;
  /** At first sorted by this. */
  first?: Sort;
};

/** Size, place, depth and time. A touch on a title sorts, a touch on a row shows the earthquake on the map. */
export function QuakeTable(props: QuakeTableProps) {
  const { quakes, period, now, city, marked, onSelect, away, rows: length = ROWS } = props;
  const t = useWords();
  const own = appWords[t.lang];
  const [sort, setSort] = useState<Sort>(props.first ?? { by: "when", isDown: true });
  const rows = useMemo(() => sortQuakes(quakes, sort, length, away), [quakes, sort, length, away]);
  const widths = useWidths();
  const title =
    (typeof props.title === "function" ? props.title(sort) : props.title) ??
    (sort.by === "when" && sort.isDown
      ? t.now.latestList
      : sort.by === "size" && sort.isDown
        ? t.now.strongestList(period)
        : t.now.count(quakes.length, period));

  const head = (by: Column, label: string) => {
    const isSorted = sort.by === by;
    const Arrow = sort.isDown ? ChevronDown : ChevronUp;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${own.sort}`}
        accessibilityState={{ selected: isSorted }}
        onPress={() => setSort({ by, isDown: isSorted ? !sort.isDown : FIRST[by] })}
        style={[styles.title, widths[by], by !== "size" && styles.right]}
      >
        <Words kind={isSorted ? "smallStrong" : "small"} colour={isSorted ? "ink" : "soft"} numberOfLines={1}>
          {label}
        </Words>
        {isSorted && <Arrow size={14} color={PLAIN.ink} />}
      </Pressable>
    );
  };
  return (
    <View style={styles.table}>
      <Phrases kind="list" accessibilityRole="header" accessibilityLiveRegion="polite">
        {title}
      </Phrases>
      <View style={[styles.line, styles.head]}>
        {head("size", own.size)}
        <View style={styles.place}>
          {!widths.isLarge && (
            <Words kind="small" colour="soft" numberOfLines={1}>
              {own.place}
            </Words>
          )}
        </View>
        {away ? head("away", own.away) : head("depth", t.common.depth)}
        {head("when", own.when)}
      </View>
      {rows.map((quake) => (
        <Row
          key={quake.id}
          {...{ quake, city, now, widths }}
          km={away?.get(quake.id)}
          isMarked={quake.id === marked?.id}
          onPress={() => onSelect(quake)}
        />
      ))}
    </View>
  );
}

/** With large letters, depth and time have no room beside the place and go below it. */
function useWidths() {
  const isLarge = useWindowDimensions().fontScale > 1.3;
  const isBurmese = useWords().lang === "my";
  const scale = Math.min(1.3, useScale("small"));
  if (isLarge) return { isLarge, size: {}, depth: {}, away: {}, when: {} };
  const middle = { width: (isBurmese ? 76 : 64) * scale };
  return {
    isLarge,
    size: { width: (isBurmese ? 68 : 60) * scale },
    depth: middle,
    away: { width: 78 * scale },
    when: { width: 66 * scale },
  };
}

type RowProps = {
  quake: Earthquake;
  km?: number;
  city: City | null;
  now: number;
  widths: ReturnType<typeof useWidths>;
  isMarked: boolean;
  onPress: () => void;
};

function Row({ quake, km, city, now, widths, isMarked, onPress }: RowProps) {
  const t = useWords();
  const { timeZone } = useRegion();
  const scale = useScale("list");
  const { year, clock } = momentOf(quake.time, timeZone);
  const isThisYear = year === momentOf(now, timeZone).year;
  const whole = t.formatDay(quake.time);
  // "26 Dec" and the time, or the year when it was another one.
  const day = whole.replace(t.year(year), "").replace(/^[-\s]+|[-\s]+$/g, "");
  const below = isThisYear ? clock.replace(/\d/g, (digit) => t.plain(Number(digit))) : t.year(year);
  const depth = quake.depth === null ? "–" : t.page.km(quake.depth);
  // The Burmese word for the unit is long, and Android would break it anywhere.
  const middle = km === undefined ? depth : t.page.km(km);
  const middleInLines = t.lang === "my" ? middle.replace("\u00a0", "\n") : middle;
  const note = t.describeNote(quake, city);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLanguage={t.lang}
      accessibilityLabel={[
        t.describeQuake(quake),
        km !== undefined && `${t.page.km(km)} ${t.near.away}`,
        t.depthOf(quake.depth),
        whole,
        note,
      ]
        .filter(Boolean)
        .join(". ")}
      accessibilityState={{ selected: isMarked }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.line,
        styles.row,
        isMarked && { backgroundColor: PLAIN.selected },
        pressed && { backgroundColor: PLAIN.press },
      ]}
    >
      {/* The colours of the map. They are light, but the dark number in them can be read. */}
      <View style={[{ alignItems: "center" }, widths.isLarge ? { width: 58 * scale } : widths.size]}>
        <Ball quake={quake} />
      </View>
      <View style={styles.place}>
        <Phrases kind="strong">{t.place(quake.place)}</Phrases>
        {note !== "" && (
          <Phrases kind="small" colour="soft">
            {note}
          </Phrases>
        )}
        {widths.isLarge && <Words colour="soft">{[middle, day, below].join(", ")}</Words>}
      </View>
      {!widths.isLarge && (
        <>
          <Words kind="small" style={[widths.depth, styles.number]}>
            {middleInLines}
          </Words>
          <View style={widths.when}>
            <Words kind="small" style={styles.number}>
              {day}
            </Words>
            <Words kind="small" colour="soft" style={styles.number}>
              {below}
            </Words>
          </View>
        </>
      )}
    </Pressable>
  );
}

/** The magnitude in the colour of the depth. */
export function Ball({ quake }: { quake: Earthquake }) {
  const t = useWords();
  const scale = useScale("list");
  const side = Math.round(Math.min(54, 38 + Math.max(0, quake.magnitude - 1.5) * 3) * scale);
  const kind = colourOf(quake);
  return (
    <ColoursContext value={PLAIN}>
      <View
        style={[styles.ball, { width: side, height: side, backgroundColor: SEA[kind === "unknown" ? "soft" : kind] }]}
      >
        <Words kind="ball">{t.magnitude(quake.magnitude)}</Words>
      </View>
    </ColoursContext>
  );
}

const styles = StyleSheet.create({
  table: { marginTop: 32 },
  line: { flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: -10, paddingHorizontal: 10 },
  head: { marginTop: 4 },
  title: { flexDirection: "row", alignItems: "center", minHeight: 44 },
  right: { justifyContent: "flex-end" },
  place: { flex: 1, paddingLeft: 6 },
  row: { minHeight: 68, paddingVertical: 8, borderRadius: 16 },
  ball: { borderRadius: 99, alignItems: "center", justifyContent: "center" },
  number: { textAlign: "right" },
});
