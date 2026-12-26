import { cn } from "cn";
import { type KeyboardEvent, useState } from "react";
import { controlStyle, Field, type FieldProps, useField } from "./field.tsx";

type SearchFieldProps = Omit<FieldProps, "error"> & {
  /** The chosen name, or "" for none. */
  value: string;
  placeholder?: string;
  /** Names that fit what is typed, the best first. */
  suggest: (text: string) => string[];
  onChoose: (name: string) => void;
  /** For screen readers. */
  listLabel: string;
  /** Shown when nothing fits. */
  noMatch: string;
};

/**
 * A text field with suggestions, for one name out of a known list.
 * Built after the "combobox" pattern of the ARIA guide: the focus stays in the field, the arrows move the mark.
 */
export function SearchField({ value, placeholder, suggest, onChoose, noMatch, listLabel, ...props }: SearchFieldProps) {
  /** What is typed, or null when nobody is typing. */
  const [text, setText] = useState<string | null>(null);
  const [marked, setMarked] = useState(0);
  const names = text === null ? [] : suggest(text);
  const isLost = text !== null && text.trim() !== "" && names.length === 0;
  const field = useField(props.hint, isLost ? noMatch : undefined);
  const { id } = field.control;
  const isOpen = names.length > 0;

  function choose(name: string) {
    setText(null);
    onChoose(name);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") return setText(null);
    if (!isOpen) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setMarked((marked + step + names.length) % names.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(names[marked]!);
    }
  }

  return (
    <Field {...props} error={isLost ? noMatch : undefined} field={field}>
      <span className="relative block">
        <input
          type="text"
          role="combobox"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={placeholder}
          {...field.control}
          aria-expanded={isOpen}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={isOpen ? `${id}-${marked}` : undefined}
          value={text ?? value}
          onChange={(event) => {
            setText(event.target.value);
            setMarked(0);
            // An empty field means every place.
            if (event.target.value === "" && value !== "") onChoose("");
          }}
          onFocus={(event) => event.target.select()}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const exact = names.find((name) => name.toLowerCase() === text?.trim().toLowerCase());
            if (exact) choose(exact);
            else setText(null);
          }}
          className={cn(controlStyle, "px-3 placeholder:text-soft")}
        />
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={listLabel}
          hidden={!isOpen}
          className="absolute inset-x-0 top-full z-10 mt-1 rounded-control border border-control bg-page"
        >
          {names.map((name, i) => (
            <li
              key={name}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === marked}
              // Keeps the focus in the field.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setMarked(i)}
              onClick={() => choose(name)}
              className="flex min-h-11 cursor-pointer items-center px-3 aria-selected:bg-selected"
            >
              {name}
            </li>
          ))}
        </ul>
      </span>
    </Field>
  );
}
