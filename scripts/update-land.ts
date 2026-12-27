// Writes land.json of a region, the outline that is drawn, from borders.json. Run it after update-borders.ts.
import { readFile, writeFile } from "node:fs/promises";
import { simplify } from "../src/core/algorithms/simplify.ts";
import type { Borders } from "../src/core/zone.ts";
import { chosenCountry, fileOf } from "./countries.ts";

/** In degrees. On the largest map this is less than one pixel. */
const TOLERANCE = 0.02;

const id = chosenCountry();
const { country } = JSON.parse(await readFile(fileOf(id, "borders.json"), "utf8")) as Borders;
const path = country
  .map((ring) => simplify(ring, TOLERANCE))
  .filter((ring) => ring.length > 3)
  .map(
    (ring) =>
      `M${ring
        .slice(0, -1)
        .map(([x, y]) => `${Number(x.toFixed(2))} ${Number(y.toFixed(2))}`)
        .join("L")}Z`,
  )
  .join("");

await writeFile(fileOf(id, "land.json"), JSON.stringify({ path }) + "\n");
console.log(`${Math.round(path.length / 1024)} KB`);
