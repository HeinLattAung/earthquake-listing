import { useWords } from "../../components/words.tsx";
import { SelectField } from "../../components/ui/field.tsx";
import { CITIES, type City } from "../../core/cities.ts";
import type { Earthquake } from "../../core/earthquake.ts";

type CityPickerProps = { city: City | null; quake: Earthquake; onChoose: (name: string) => void };

export function CityPicker({ city, quake, onChoose }: CityPickerProps) {
  const t = useWords();
  return (
    <div className="md:w-72">
      <SelectField
        label={t.common.yourCity}
        isInline
        value={city?.name ?? ""}
        onChange={(event) => onChoose(event.target.value)}
      >
        <option value="">{t.common.choose}</option>
        {CITIES.map(({ name }) => (
          <option key={name} value={name}>
            {t.town(name)}
          </option>
        ))}
      </SelectField>
      <p aria-live="polite" className="type-lead mt-2 md:text-right">
        {city ? t.describeDistance(quake, city) : t.common.seeHowFar}
      </p>
    </div>
  );
}
