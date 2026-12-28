import { ALARM, type Colours, PLAIN, SEA, UNDERGROUND } from "../src/colours.ts";

function luminance(colour: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(colour.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(one: string, other: string): number {
  const [dark, light] = [luminance(one), luminance(other)].toSorted((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

it.each(Object.entries({ PLAIN, ALARM, UNDERGROUND, SEA }))("can be read on %s", (name, colours: Colours) => {
  const weak: string[] = [];
  const need = (front: keyof Colours, back: keyof Colours, least: number) => {
    if (contrast(colours[front], colours[back]) < least) weak.push(`${front} on ${back}`);
  };
  for (const text of ["ink", "soft"] as const) for (const back of ["page", "press"] as const) need(text, back, 4.5);
  need("control", "page", 3);
  if (name !== "ALARM") {
    need("ink", "selected", 4.5);
    need("soft", "selected", 4.5);
    for (const dot of ["shallow", "middle", "deep"] as const) need(dot, "page", 3);
  }
  // Names of towns stand on the country.
  if (name === "SEA") for (const text of ["ink", "soft", "shallow", "middle", "deep"] as const) need(text, "land", 3);
  // The magnitude stands inside a ball with the colour of its depth.
  if (name === "SEA") {
    for (const ball of ["shallow", "middle", "deep", "soft"] as const) {
      expect(contrast(PLAIN.ink, colours[ball])).toBeGreaterThan(4.5);
    }
  }
  expect(weak).toEqual([]);
});
