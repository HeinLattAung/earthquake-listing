import { View } from "react-native";
import { DEPTHS } from "../../../src/core/depth.ts";
import { type Filters, FIRST_YEAR, MAGNITUDES } from "../../../src/core/filters.ts";
import { Select, TownField } from "../parts/field.tsx";
import { useRegion, useWords } from "../settings.tsx";

type FilterBarProps = { filters: Filters; thisYear: number; onChange: (changes: Partial<Filters>) => void };

export function FilterBar({ filters: { from, to, magnitude, depth, near }, thisYear, onChange }: FilterBarProps) {
  const t = useWords();
  const { towns } = useRegion();
  const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => ({
    value: thisYear - i,
    label: t.year(thisYear - i),
  }));
  const any = { value: null, label: t.history.any };
  const pair = { flexDirection: "row", gap: 16 } as const;
  const half = { flex: 1 };

  return (
    <View accessibilityLabel={t.history.filter} style={{ gap: 12, maxWidth: 480 }}>
      <TownField
        label={t.history.near}
        empty={t.history.anyTown}
        none={t.history.anyTown}
        towns={towns}
        town={near}
        onChoose={(near) => onChange({ near })}
      />
      <View style={pair}>
        <Select
          label={t.history.from}
          style={half}
          options={years}
          value={from}
          onChange={(from) => onChange({ from, to: Math.max(to, from) })}
        />
        <Select
          label={t.history.to}
          style={half}
          options={years}
          value={to}
          onChange={(to) => onChange({ to, from: Math.min(from, to) })}
        />
      </View>
      <View style={pair}>
        <Select
          label={t.common.magnitude}
          style={half}
          options={[any, ...MAGNITUDES.map((value) => ({ value, label: t.history.orMore(value) }))]}
          value={magnitude}
          onChange={(magnitude) => onChange({ magnitude })}
        />
        <Select
          label={t.common.depth}
          style={half}
          options={[any, ...DEPTHS.map((value) => ({ value, label: t.common.depths[value] }))]}
          value={depth}
          onChange={(depth) => onChange({ depth })}
        />
      </View>
    </View>
  );
}
