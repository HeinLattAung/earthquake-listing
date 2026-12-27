import { useRegion, useWords } from "../../components/words.tsx";
import { SearchField } from "../../components/ui/search-field.tsx";
import { SelectField } from "../../components/ui/field.tsx";
import { DEPTHS } from "../../core/depth.ts";
import { type Filters, FIRST_YEAR, MAGNITUDES } from "../../core/filters.ts";
import { findTowns } from "../../core/find-towns.ts";

type FilterBarProps = { filters: Filters; thisYear: number; onChange: (changes: Partial<Filters>) => void };

export function FilterBar({ filters, thisYear, onChange }: FilterBarProps) {
  const t = useWords();
  const { towns } = useRegion();
  const { from, to, magnitude, depth, near } = filters;
  const suggest = (text: string) => [...new Set(findTowns(towns, text, 6, t.town).map(({ name }) => t.town(name)))];
  const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => thisYear - i);
  const yearOptions = years.map((year) => (
    <option key={year} value={year}>
      {t.year(year)}
    </option>
  ));

  return (
    <div
      role="search"
      aria-label={t.history.filter}
      className="grid grid-cols-2 gap-4 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr_1.3fr]"
    >
      <SearchField
        label={t.history.near}
        listLabel={t.history.suggestions}
        className="col-span-2 lg:col-span-1"
        placeholder={t.history.anyTown}
        value={near ? t.town(near.name) : ""}
        suggest={suggest}
        noMatch={t.history.noTown}
        onChoose={(name) => onChange({ near: towns.find((town) => t.town(town.name) === name) ?? null })}
      />
      <SelectField
        label={t.history.from}
        value={from}
        onChange={({ target }) => onChange({ from: Number(target.value), to: Math.max(to, Number(target.value)) })}
      >
        {yearOptions}
      </SelectField>
      <SelectField
        label={t.history.to}
        value={to}
        onChange={({ target }) => onChange({ to: Number(target.value), from: Math.min(from, Number(target.value)) })}
      >
        {yearOptions}
      </SelectField>
      <SelectField
        label={t.common.magnitude}
        value={magnitude ?? ""}
        onChange={({ target }) => onChange({ magnitude: Number(target.value) || null })}
      >
        <option value="">{t.history.any}</option>
        {MAGNITUDES.map((least) => (
          <option key={least} value={least}>
            {t.history.orMore(least)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t.common.depth}
        value={depth ?? ""}
        onChange={({ target }) => onChange({ depth: DEPTHS.find((kind) => kind === target.value) ?? null })}
      >
        <option value="">{t.history.any}</option>
        {DEPTHS.map((kind) => (
          <option key={kind} value={kind}>
            {t.common.depths[kind]}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
