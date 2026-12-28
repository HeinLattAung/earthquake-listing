// Writes data.js for the drafts: the last year in and around Thailand, and the strongest one as an example.
import { readFile, writeFile } from "node:fs/promises";
const from = new URL("../../../src/regions/thailand/", import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(name, from), "utf8"));
const { savedAt, earthquakes } = await read("history.json");
const small = ([id, magnitude, time, longitude, latitude, depth, place]) => ({ id, magnitude, time, longitude, latitude, depth, place });
const year = earthquakes.filter(([, , time]) => time > savedAt - 365 * 86400).map(small);
const strongest = small(earthquakes.toSorted((a, b) => b[1] - a[1])[0]);
const land = (await read("land.json")).path;
await writeFile(new URL("data.js", import.meta.url), `window.DATA = ${JSON.stringify({ savedAt, year, strongest, land })};\n`);
console.log(year.length, strongest, year[0]);

// One file that opens without a server.
const here = (name) => new URL(name, import.meta.url);
const text = (name) => readFile(here(name), "utf8");
let css = await text("style.css");
for (const weight of [400, 600]) {
  const font = await readFile(here(`../../../mobile/assets/fonts/archivo-latin-${weight}.ttf`));
  css = css.replace(`archivo-latin-${weight}.ttf`, `data:font/ttf;base64,${font.toString("base64")}`);
}
const page = (await text("index.html"))
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script src="data.js"></script><script src="themes.js"></script><script src="app.js"></script><script src="planet.js"></script>', "")
  .replace("</body>", () => "");
await writeFile(here("open-me.html"), page.replace("</html>", "") + `<script>${await text("data.js")}</script><script>${await text("themes.js")}</script><script>${await text("app.js")}</script><script>${await text("planet.js")}</script></body></html>`);
