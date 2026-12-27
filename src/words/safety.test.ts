import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { englishSafety } from "./safety.ts";

const textsIn = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Object.values(value as object).flatMap(textsIn);

// The list is not in the repository, because nobody has approved its Burmese yet.
it.skipIf(!existsSync("docs/burmese-safety.md"))("says exactly what the native reader was asked to check", () => {
  const cells = readFileSync("docs/burmese-safety.md", "utf8")
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split("|")[2]!.trim());
  const texts = textsIn(englishSafety);
  expect(texts.length).toBeGreaterThan(50);
  for (const text of texts) expect(cells).toContain(text);
});
