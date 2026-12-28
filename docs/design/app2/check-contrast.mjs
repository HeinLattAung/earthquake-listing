// Text needs 4.5 to 1, dots and marks 3 to 1.
import { readFileSync } from "node:fs";
const { THEMES, ALARM } = new Function(`${readFileSync(new URL("themes.js", import.meta.url), "utf8")}; return { THEMES, ALARM };`)();
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let bad = 0;
const need = (where, a, b, least) => { const r = ratio(a, b); if (r < least) { bad++; console.log(where, a, b, r.toFixed(2), "needs", least); } };
for (const [id, t] of Object.entries(THEMES)) {
  for (const s of [t, { ...t, ...ALARM }]) {
    for (const [ink, back] of [[s.ink, s.ground], [s.soft, s.ground], [s.ink, s.chosen], [s.soft, s.chosen], [s.ink, s.land], [s.airInk, s.air], [s.airSoft, s.air], [s.airInk, s.airChosen], [s.airSoft, s.airChosen]]) need(id, ink, back, 4.5);
    for (const d of s.dots) { need(id + " dot", d, s.ground, 3); need(id + " dot on chosen", d, s.chosen, 3); }
    for (const m of s.marks) { need(id + " mark", m, s.air, 3); need(id + " mark on chosen", m, s.airChosen, 3); }
  }
}
// Direction C: the words stand on the two upper bands of the sky, the lists on the lowest layer.
const planet = readFileSync(new URL("planet.js", import.meta.url), "utf8");
const { SKIES, LAYERS, GLOW } = new Function(`${planet.slice(0, planet.indexOf("const hour"))}; return { SKIES, LAYERS, GLOW };`)();
for (const [id, { bands, ink, soft }] of Object.entries(SKIES)) for (const band of bands.slice(0, 2)) { need(id, ink, band, 4.5); need(id, soft, band, 4.5); }
for (const [, layer] of LAYERS) { need("layer", "#d5d9ff", layer, 4.5); for (const glow of GLOW) need("glow", glow, layer, 3); }
for (const day of ["#1f1c7a", "#33208a", "#4c2492", "#672794", "#812a8e", "#9a2e83", "#ad3374"]) { need("day", "#f0e4ff", day, 4.5); for (const glow of GLOW) { need("ball", glow, day, 3); need("number", "#15155e", glow, 4.5); } }
console.log(bad ? `${bad} too weak` : "all strong enough");
