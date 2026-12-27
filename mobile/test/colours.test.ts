import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ALARM, PLAIN, UNDERGROUND } from "../src/colours.ts";

const css = readFileSync(join(__dirname, "../../src/app/globals.css"), "utf8");

function tokens(selector: string): Record<string, string> {
  const block = css.slice(css.indexOf(`\n${selector} {`)).split("}")[0]!;
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]),
  );
}

it("has the colours of the website", () => {
  const plain = tokens(":root");
  const alarm = { ...plain, ...tokens(".surface-alarm") };
  const underground = { ...plain, ...tokens(".surface-underground") };
  for (const name of Object.keys(PLAIN) as (keyof typeof PLAIN)[]) {
    expect([name, PLAIN[name]]).toEqual([name, plain[name]]);
    expect([name, ALARM[name]]).toEqual([name, alarm[name]]);
    expect([name, UNDERGROUND[name]]).toEqual([name, underground[name]]);
  }
});
