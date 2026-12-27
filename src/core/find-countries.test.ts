import { describe, expect, it } from "vitest";
import countries from "../regions/world/index.json" with { type: "json" };
import { byLetter, findCountries } from "./find-countries.ts";

const names = (text: string) => findCountries(countries, text).map(({ name }) => name);

describe("findCountries", () => {
  it("gives all without a text, and none for signs only", () => {
    expect(names(" ")).toHaveLength(countries.length);
    expect(names("??")).toEqual([]);
  });
  it.each([
    ["jap", "Japan"],
    ["burma", "Myanmar"],
    ["usa", "United States"],
    ["zealand", "New Zealand"],
    ["cote d'ivoire", "Côte d’Ivoire"],
    ["holland", "Netherlands"],
    ["turkey", "Türkiye"],
  ])("finds %s", (text, name) => expect(names(text)).toContain(name));
  it("only looks at the beginning of a word", () => expect(names("apan")).toEqual([]));
});

it("puts every country under one letter, in order", () => {
  const letters = byLetter(countries);
  expect(letters.flatMap(({ countries }) => countries)).toHaveLength(countries.length);
  expect(letters.map(({ letter }) => letter)).toEqual(letters.map(({ letter }) => letter).sort());
  expect(letters[0]!.countries.map(({ name }) => name)).toContain("Åland Islands");
});
