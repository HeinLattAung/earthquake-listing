"use client";

import { useState } from "react";
import { Notice } from "../../components/ui/notice.tsx";
import { TextField } from "../../components/ui/field.tsx";
import { useRegion, useWords } from "../../components/words.tsx";
import { byLetter, type Country, findCountries } from "../../core/find-countries.ts";
import { rememberSite } from "../../words/chosen-site.ts";
import { pathIn } from "../../words/langs.ts";

export function CountryList({ countries }: { countries: readonly Country[] }) {
  const t = useWords();
  const [text, setText] = useState("");
  const found = findCountries(countries, text);
  return (
    <>
      <TextField
        label={t.countries.search}
        type="search"
        placeholder={t.countries.example}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="mt-7 md:w-80"
      />
      <p role="status" className="sr-only">
        {text && t.countries.found(found.length)}
      </p>
      {found.length === 0 ? (
        <Notice title={t.countries.none} className="mt-7">
          {t.countries.noneText}
        </Notice>
      ) : (
        <>
          <p className="type-small mt-7 text-soft">{t.countries.strongest}</p>
          <div className="mt-1 gap-16 md:columns-2 lg:columns-3">
            {byLetter(found).map(({ letter, countries }) => (
              <section key={letter} className="pt-4">
                <h2 className="type-list break-after-avoid pb-1">{letter}</h2>
                <ul className="-mx-2">
                  {countries.map((country) => (
                    <li key={country.id} className="break-inside-avoid border-t border-line">
                      <Row country={country} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Row({ country: { id, name, strongest } }: { country: Country }) {
  const t = useWords();
  const isCurrent = useRegion().id === id;
  const site = { lang: "en", region: id } as const;
  return (
    // A full page load: another country is another site, with its own title and icon on the home screen.
    <a
      href={pathIn(site, "/")}
      onClick={() => rememberSite(site)}
      aria-current={isCurrent ? "true" : undefined}
      className="flex min-h-11 items-baseline justify-between gap-4 px-2 py-2.5 transition-colors hover:bg-hover active:bg-press"
    >
      <span className={isCurrent ? "font-strong" : undefined}>
        {name}
        {isCurrent && <span className="type-small font-normal text-soft"> {t.countries.current}</span>}
      </span>
      <span className="whitespace-nowrap text-soft">
        {strongest ? t.countries.strongestOf(strongest.magnitude, strongest.year) : t.countries.nothing}
      </span>
    </a>
  );
}
