export type Country = {
  /** Its address. Myanmar has none. */
  id: string;
  name: string;
  /** Other names, and the code, that people type. */
  also: readonly string[];
  strongest: { magnitude: number; year: number } | null;
};

/** "Côte d’Ivoire" is found with "cote d'ivoire" too. */
const simple = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim();

/** The beginning of any word counts. Without a text, all countries. */
export function findCountries(countries: readonly Country[], text: string): readonly Country[] {
  const wanted = simple(text);
  if (!wanted) return text.trim() ? [] : countries;
  return countries.filter(({ name, also }) =>
    [name, ...also].some((other) => ` ${simple(other)}`.includes(` ${wanted}`)),
  );
}

export type Letter = { letter: string; countries: Country[] };

/** For a long list: A, B, C. "Åland Islands" is under A. */
export function byLetter(countries: readonly Country[]): Letter[] {
  const letters = new Map<string, Country[]>();
  for (const country of countries) {
    const letter = simple(country.name)[0]!.toUpperCase();
    letters.set(letter, [...(letters.get(letter) ?? []), country]);
  }
  return [...letters]
    .map(([letter, found]) => ({ letter, countries: found }))
    .sort((a, b) => a.letter.localeCompare(b.letter));
}
