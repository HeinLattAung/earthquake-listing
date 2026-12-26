import type { ReactNode } from "react";

type ChoiceProps<Value extends string> = {
  /** For screen readers: what is being chosen. */
  label: string;
  name: string;
  options: readonly { value: Value; label: ReactNode; isDisabled?: boolean }[];
  value?: Value;
  defaultValue?: Value;
  onChange?: (value: Value) => void;
};

/** One of a few options, all visible. Real radio buttons, so arrow keys and screen readers just work. */
export function Choice<Value extends string>({
  label,
  name,
  options,
  value,
  defaultValue,
  onChange,
}: ChoiceProps<Value>) {
  return (
    <fieldset className="flex w-full min-w-0 rounded-control border border-control md:w-fit">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex min-h-11 flex-1 cursor-pointer items-center justify-center border-control px-2 text-center transition-colors not-first-of-type:border-l first-of-type:rounded-l-[3px] last-of-type:rounded-r-[3px] hover:bg-hover active:bg-press has-checked:bg-ink has-checked:text-page has-disabled:cursor-not-allowed has-disabled:bg-transparent has-disabled:text-soft has-focus-visible:z-1 md:px-4.5 md:whitespace-nowrap"
        >
          <input
            type="radio"
            className="absolute inset-0 cursor-[inherit] appearance-none outline-none"
            name={name}
            value={option.value}
            disabled={option.isDisabled}
            onChange={onChange && (() => onChange(option.value))}
            {...(value === undefined
              ? { defaultChecked: option.value === defaultValue }
              : { checked: option.value === value })}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
