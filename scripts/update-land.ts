// Writes src/data/land.json, the outline that is drawn, from borders.json. Run it after update-borders.ts.
import { writeFile } from "node:fs/promises";
import { simplify } from "../src/core/algorithms/simplify.ts";
import type { Borders } from "../src/core/zone.ts";
import bordersFile from "../src/data/borders.json" with { type: "json" };

/** In degrees. On the largest map this is less than one pixel. */
const TOLERANCE = 0.02;

const path = (bordersFile as unknown as Borders).myanmar
  .map((ring) => simplify(ring, TOLERANCE))
  .filter((ring) => ring.length > 3)
  .map((ring) => `M${ring.slice(0, -1).map(([x, y]) => `${Number(x.toFixed(2))} ${Number(y.toFixed(2))}`).join("L")}Z`)
  .join("");

await writeFile(new URL("../src/data/land.json", import.meta.url), JSON.stringify({ path }) + "\n");
console.log(`${Math.round(path.length / 1024)} KB`);
