import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`\n${selector} {`);
  if (start < 0) throw new Error(`No ${selector} in globals.css`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]),
  );
}

/** Contrast as WCAG 2 defines it. */
function contrast(a: string, b: string): number {
  const light = (colour: string) => {
    const [red, green, blue] = [1, 3, 5].map((i) => {
      const part = parseInt(colour.slice(i, i + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
  };
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

const TEXT = 4.5;
const SHAPE = 3;
const onEverySurface = [
  ["ink", "page", TEXT],
  ["soft", "page", TEXT],
  ["ink", "hover", TEXT],
  ["soft", "hover", TEXT],
  ["ink", "press", TEXT],
  ["soft", "press", TEXT],
  ["control", "page", SHAPE],
  // A main button that is off.
  ["selected-soft", "line", TEXT],
] as const;
const withPlots = [
  ["ink", "selected", TEXT],
  ["selected-soft", "selected", TEXT],
  ["shallow", "page", SHAPE],
  ["middle", "page", SHAPE],
  ["deep", "page", SHAPE],
] as const;
const surfaces = [
  [":root", [...onEverySurface, ...withPlots]],
  [".surface-underground", [...onEverySurface, ...withPlots]],
  [".surface-alarm", onEverySurface],
] as const;

describe.each(surfaces)("contrast on %s", (selector, pairs) => {
  const colours = { ...tokens(":root"), ...tokens(selector) };
  it.each(pairs)("%s on %s is at least %d", (front, back, least) => {
    expect(contrast(colours[front]!, colours[back]!)).toBeGreaterThanOrEqual(least);
  });
});

it("measures contrast correctly", () => expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5));
