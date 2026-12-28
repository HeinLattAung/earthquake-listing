/** Direction C. The country is a little planet: towns stand on its curve, and earthquakes glow inside at their depth. */
const R = 620, TOP = 356, LAT = (Math.PI / 180) * 3.4;
const SKIES = {
  dawn: { bands: ["#2b3f8f", "#5450a8", "#ef8fa9", "#ffd0a0"], ink: "#ffffff", soft: "#e6e4ff", sun: "#ffe9b8", height: 0.22, lit: true },
  day: { bands: ["#7cc8ff", "#9bd7ff", "#bfe7ff", "#e4f6ff"], ink: "#0d1747", soft: "#26346b", sun: "#ffd84a", height: 0.6, lit: false },
  dusk: { bands: ["#35196b", "#6a2478", "#d14b79", "#ff9a5e"], ink: "#ffffff", soft: "#ecd9f7", sun: "#ffc64a", height: 0.2, lit: true },
  night: { bands: ["#0a0f33", "#111a4d", "#1b2868", "#2a3b88"], ink: "#ffffff", soft: "#c3cdf5", sun: "#f4f1dc", height: 0.6, lit: true, stars: true },
  strong: { bands: ["#8f0f24", "#a11129", "#b8152f", "#c9233c"], ink: "#ffffff", soft: "#ffffff" },
};
const LAYERS = [[0, "#3a37b8"], [0.27, "#2f2ca3"], [0.52, "#26248d"], [0.78, "#1d1c76"], [1.08, "#15155e"]];
const GLOW = ["#ffd84a", "#ff9ec6", "#7df0d2"];
const hour = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "numeric" }).format(new Date()));
const skyNow = () => { const h = hour(); return h < 5 || h >= 19 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk"; };
let sky = skyNow();
/** The same "random" numbers every time. */
const chance = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

/** What stands on the ground, from south to north. Drawn upwards from (0, 0). */
const THINGS = [
  { at: 5.6, draw: karst }, { at: 6.75, draw: boat }, { at: 7.88, name: "Phuket", draw: karst }, { at: 9.1, draw: palms },
  { at: 10.2, draw: palms }, { at: 11.5, draw: trees }, { at: 13.76, name: "Bangkok", draw: city }, { at: 15.6, draw: trees },
  { at: 16.7, draw: stupa }, { at: 17.6, draw: trees }, { at: 18.79, name: "Chiang Mai", draw: mountains }, { at: 20.3, draw: trees }, { at: 21.3, draw: hills },
];
const shape = (c, fill, points) => { c.fillStyle = fill; c.beginPath(); for (const [x, y] of points) c.lineTo(x, -y); c.fill(); };
function karst(c, p) {
  for (const [x, w, h, k] of [[-26, 22, 34, 0], [18, 18, 24, 0], [-4, 26, 50, 1]]) { c.fillStyle = k ? p.near : p.far; c.beginPath(); c.moveTo(x - w / 2, 2); c.bezierCurveTo(x - w * 0.62, -h * 0.7, x - w * 0.4, -h, x, -h); c.bezierCurveTo(x + w * 0.45, -h, x + w * 0.55, -h * 0.6, x + w / 2, 2); c.fill(); }
}
function boat(c, p) { shape(c, p.accent, [[-17, 9], [-11, 1], [12, 1], [20, 15], [11, 6], [-9, 6]]); shape(c, p.near, [[-6, 7], [-6, 13], [6, 13], [6, 7]]); }
function palms(c, p) {
  for (const [x, h] of [[-9, 25], [7, 33]]) { c.strokeStyle = p.near; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, 1); c.quadraticCurveTo(x + 1, -h * 0.6, x + 5, -h); c.stroke();
    for (const a of [-2.9, -2.2, -1.2, -0.4, 0.25]) { c.beginPath(); c.moveTo(x + 5, -h); c.quadraticCurveTo(x + 5 + Math.cos(a) * 8, -h + Math.sin(a) * 9, x + 5 + Math.cos(a) * 14, -h + Math.sin(a) * 5 + 5); c.stroke(); } }
}
function trees(c, p) { for (const [x, r, k] of [[-18, 8, 0], [16, 9, 0], [-3, 12, 1]]) { c.fillStyle = p.near; c.fillRect(x - 1, -r * 1.4, 2, r * 1.4); c.fillStyle = k ? p.leaf : p.far; c.beginPath(); c.arc(x, -r * 1.7, r, 0, TAU); c.fill(); } }
function city(c, p) {
  [[-44, 13, 26, 0], [-29, 12, 42, 1], [-15, 15, 58, 0], [2, 11, 37, 1], [30, 13, 48, 0], [45, 12, 30, 1]].forEach(([x, w, h, k], i) => {
    c.fillStyle = k ? p.near : p.far; c.fillRect(x - w / 2, -h, w, h + 2);
    for (let y = 6; y < h - 5; y += 7) for (const dx of [-3, 2]) if (chance(i * 9 + y + dx) > 0.35) { c.fillStyle = p.window; c.fillRect(x + dx - 0.5, -h + y, 2.4, 3); }
  });
  c.save(); c.translate(17, 0); c.scale(0.62, 0.8); stupa(c, p); c.restore();
}
/** The bell shape of a temple. */
function stupa(c, p) {
  c.fillStyle = p.gold; c.fillRect(-18, -5, 36, 7); c.fillRect(-14, -10, 28, 6); c.beginPath(); c.moveTo(-11, -9); c.bezierCurveTo(-10, -26, -4, -26, -2.6, -33); c.lineTo(0, -58); c.lineTo(2.6, -33); c.bezierCurveTo(4, -26, 10, -26, 11, -9); c.fill();
}
function mountains(c, p) {
  shape(c, p.far, [[-66, -2], [-38, 40], [-24, 27], [-2, 58], [22, 30], [36, 42], [66, -2]]); shape(c, p.near, [[-58, -2], [-30, 22], [-12, 12], [12, 32], [52, -2]]);
  c.save(); c.translate(-28, -20); c.scale(0.42, 0.42); stupa(c, p); c.restore();
}
function hills(c, p) { shape(c, p.far, [[-50, -2], [-18, 26], [4, 14], [24, 32], [54, -2]]); }

/** The rows of the table are layers, and they get warmer on the way down. */
const DAYS = ["#1f1c7a", "#33208a", "#4c2492", "#672794", "#812a8e", "#9a2e83", "#ad3374"];
const CORE = "#ffbe55", ROWS = 12;
const blend = (a, b, x) => `#${[1, 3, 5].map((k) => Math.round(mix(parseInt(a.slice(k, k + 2), 16), parseInt(b.slice(k, k + 2), 16), x)).toString(16).padStart(2, "0")).join("")}`;
const layer = (i) => { const at = (i / (ROWS - 1)) * (DAYS.length - 1), k = Math.min(DAYS.length - 2, Math.floor(at)); return blend(DAYS[k], DAYS[k + 1], at - k); };
const shortDay = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" });
const yearOf = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", year: "numeric" });
/** Under the day stands the time, or the year if it was another one. */
const underDay = (q) => { const year = yearOf.format(q.time * 1000); return year === yearOf.format(savedAt * 1000) ? clock.format(q.time * 1000) : year; };
/** The number needs room, so even the smallest ball is 42 wide. */
const ball = (m) => Math.round(Math.min(64, 42 + Math.max(0, m - 1.5) * 4));
/** The earthquakes come newest first, so "when" is their place in the list. What a touch on a column's title sorts by; the first direction is the more useful one. */
const COLUMNS = [["size", "Size", (q) => q.magnitude, -1], ["place", "Place"], ["depth", "Depth", (q) => q.depth, 1], ["when", "When", (q, i) => -i, -1]];
/** The upper edge of a layer, a little different each time. */
const edge = (i, fill) => `<svg class="edge" viewBox="0 0 390 26" preserveAspectRatio="none" aria-hidden="true"><path fill="${fill}" d="M0 ${12 + chance(i) * 8}C${60 + chance(i + 3) * 50} ${-4 + chance(i + 5) * 8} ${130 + chance(i + 7) * 40} 26 ${200 + chance(i + 9) * 40} ${10 + chance(i + 11) * 8}S330 ${chance(i + 13) * 10} 390 ${10 + chance(i + 15) * 10}V27H0Z"/></svg>`;

class Planet extends Phone {
  /** The table under the picture. */
  dig() {
    const list = this.box.querySelector(".list");
    list.innerHTML = `<h3 id="latest">Latest earthquakes</h3><table aria-labelledby="latest"><thead><tr>${COLUMNS.map(([id, name, by]) => `<th scope="col" class="${id}">${by ? `<button data-by="${id}">${name}<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3h8L5 8z"/></svg></button>` : name}</th>`).join("")}</tr></thead><tbody></tbody></table><section class="core" style="background:${CORE}">${edge(40, CORE)}<button>All earthquakes since 1900</button></section>`;
    this.sort = { by: "when", way: -1 }; this.rows();
    for (const title of list.querySelectorAll("th button")) title.onclick = () => {
      const by = title.dataset.by; this.sort = { by, way: this.sort.by === by ? -this.sort.way : COLUMNS.find(([id]) => id === by)[3] }; this.rows(); this.say();
    };
  }
  rows() {
    const { by, way } = this.sort, value = COLUMNS.find(([id]) => id === by)[2];
    const shown = this.quakes.slice(0, ROWS).map((q, i) => [q, i]).sort((a, b) => (value(...a) - value(...b)) * way);
    this.box.querySelector("tbody").innerHTML = shown.map(([q, i], n) => `<tr style="--row:${layer(n)};--size:${ball(q.magnitude)}px;--glow:${GLOW[depthOf(q.depth)]}"><td class="size"><span class="ball">${q.magnitude.toFixed(1)}</span></td><th scope="row" class="place"><button class="find" data-i="${i}">${place(q).replace(/^./, (c) => c.toUpperCase())}</button></th><td class="depth">${Math.round(q.depth)}\u00a0km</td><td class="when">${shortDay.format(q.time * 1000).replaceAll(" ", "\u00a0")}<small>${underDay(q)}</small></td></tr>`).join("");
    for (const th of this.box.querySelectorAll("thead th")) { if (th.classList.contains(by)) th.setAttribute("aria-sort", way > 0 ? "ascending" : "descending"); else th.removeAttribute("aria-sort"); }
    for (const find of this.box.querySelectorAll(".find")) find.onclick = () => { this.choose(this.quakes[find.dataset.i]); this.box.querySelector(".scroll").scrollTo({ top: 0, behavior: isStill ? "auto" : "smooth" }); };
  }
  say() { super.say(); for (const find of this.box.querySelectorAll(".find")) find.setAttribute("aria-pressed", this.quakes[find.dataset.i] === this.at); }
  constructor(box) { super(box); this.drag(); }
  get lasts() { return 2300; }
  reset() {
    this.sky = SKIES[isStrong ? "strong" : sky]; this.sway = 0; this.wave = null; this.box.classList.add("ground"); this.H = 740;
    super.reset(); this.turn = this.at.latitude; this.dig(); this.say();
    this.box.style.setProperty("--air-ink", this.sky.ink); this.box.style.setProperty("--air-soft", this.sky.soft);
  }
  drag() {
    let from = null; const { box } = this;
    box.addEventListener("pointerdown", (e) => { if (e.target.tagName === "CANVAS" && this.t >= 1) from = { x: e.clientX, turn: this.turn, moved: false }; });
    addEventListener("pointermove", (e) => { if (!from) return; const by = e.clientX - from.x; if (Math.abs(by) > 6) from.moved = true; if (from.moved) { cancelAnimationFrame(this.frame); this.shown = 1; this.wave = null; this.sway = 0; this.turn = Math.min(21.5, Math.max(5.5, from.turn - by / R / LAT)); this.draw(); } });
    addEventListener("pointerup", () => { this.moved = from?.moved; from = null; }); addEventListener("pointercancel", () => { from = null; });
  }
  touch(x, y) { if (!this.moved) super.touch(x, y); }
  /** The ground turns to the earthquake, and its wave runs up to the towns. */
  choose(q) {
    const from = this.turn, start = performance.now(); this.at = q; this.say(); cancelAnimationFrame(this.frame);
    const step = (now) => {
      const x = isStill ? 1 : clamp((now - start) / 1500); this.turn = mix(from, q.latitude, both(part(x, 0, 0.45)));
      this.wave = isStrong || x >= 1 ? null : part(x, 0.35, 1); this.sway = isStrong || x >= 1 ? 0 : part(x, 0.5, 1); this.draw();
      if (x < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  angle(latitude) { return (latitude - this.turn) * LAT; }
  spot(latitude, down) { const a = this.angle(latitude), r = R - down; return { x: 195 + Math.sin(a) * r, y: TOP + R - Math.cos(a) * r, a }; }
  pos(q) { return this.spot(q.latitude, 34 + (Math.min(q.depth, DEEPEST) / DEEPEST) * 300); }
  draw() {
    const { c, t, sky: s } = this, H = this.H, late = this.t < 1;
    c.clearRect(0, 0, W, H); c.fillStyle = LAYERS[4][1]; c.fillRect(0, 0, W, H);
    const { wave, thick, dot } = late ? this.icon(TOP, both(part(t, 0.34, 0.6))) : { dot: { ...this.pos(this.at), r: size(this.at.magnitude) } };
    const bend = both(part(t, 0.32, 0.62)), rise = ease(part(t, 0.4, 0.75)), grow = part(t, 0.52, 0.9), spin = 1 - both(part(t, 0.34, 0.82));
    this.turn = late ? this.at.latitude - spin * 9 : this.turn;
    // Before it bends, the ground is the straight line of the icon.
    if (bend <= 0) { this.ground(wave, thick, 0); this.circle(dot.x, dot.y, dot.r, GLOW[0]); return; }
    const top = mix(290, TOP, bend), r = R / Math.max(0.02, bend), y = top + r;
    const ring = (radius, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(195, y, Math.max(0, radius), 0, TAU); c.fill(); };
    c.save(); c.globalAlpha = rise; c.fillStyle = s.bands[0]; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    if (s.stars) for (let i = 0; i < 60; i++) { c.globalAlpha = rise * (0.35 + chance(i + 90) * 0.6); c.fillStyle = "#fff"; const d = 0.8 + chance(i + 40) * 1.3; c.fillRect(chance(i) * W, chance(i + 20) * 330, d, d); }
    c.globalAlpha = rise;
    ring(r + 158 * rise, s.bands[1]);
    if (s.sun) { const far = mix(24, 24 + 145 * s.height, rise), a = Math.asin(145 / (r + far)), p = { x: 195 + Math.sin(a) * (r + far), y: y - Math.cos(a) * (r + far) }; if (s.height < 0.5) ring(r + 92 * rise, s.bands[2]); if (s.stars) { c.fillStyle = s.sun; c.beginPath(); c.arc(p.x, p.y, 17, -1.9, 1.3); c.arc(p.x - 8, p.y - 4, 15, 1.05, -1.55, true); c.fill(); } else this.circle(p.x, p.y, s.height < 0.5 ? 34 : 19, s.sun, rise); c.globalAlpha = rise; }
    if (!s.sun || s.height >= 0.5) ring(r + 92 * rise, s.bands[2]);
    ring(r + 40 * rise, s.bands[3]); c.restore();
    this.towns(grow, bend);
    // The ground and its layers.
    ring(r, isStrong ? "#ffffff" : "#3ecf97"); ring(r - 7, LAYERS[0][1]);
    // The sea around Phuket.
    if (!isStrong && bend > 0.98) { const [a, b] = [4, 8.9].map((lat) => this.angle(lat) - Math.PI / 2); c.strokeStyle = "#43a9ff"; c.lineWidth = 11; c.beginPath(); c.arc(195, y, r - 4, a, b); c.stroke(); }
    c.save(); c.beginPath(); c.arc(195, y, r - 7, 0, TAU); c.clip();
    LAYERS.slice(1).forEach(([share, fill], i) => { c.fillStyle = fill; c.beginPath(); for (let x = -10; x <= W + 10; x += 6) { const a = Math.asin((x - 195) / r), turned = a / LAT + this.turn, wobble = Math.sin(turned * (1.1 + i * 0.3) + i * 2) * 7 + Math.sin(turned * 2.7 + i) * 3; c.lineTo(x, y - Math.cos(a) * r + 34 + share * 300 * bend + wobble); } c.lineTo(W + 10, H); c.lineTo(-10, H); c.fill(); });
    this.wavesOf(dot); this.inside(part(t, 0.55, 1), dot, bend); c.restore();
    const rest = part(t, 0.8, 1);
    for (const { at, name } of THINGS) if (name) { const p = this.spot(at, 24); c.save(); c.globalAlpha = rest; c.translate(p.x, p.y); c.rotate(p.a); this.text(name, 0, 0, "#fff", "center", name === CITY.name ? 600 : 400, 14); c.restore(); }
    c.globalAlpha = 1;
  }
  towns(grow, bend) {
    const { c } = this, lit = this.sky.lit;
    const p = isStrong ? { far: "#6f0b1c", near: "#5c0816", leaf: "#5c0816", accent: "#5c0816", gold: "#7d0f22", window: "#7d0f22" }
      : this.sky.stars ? { far: "#5766c8", near: "#3b489f", leaf: "#2f8a80", accent: "#ff6b93", gold: "#ffb53d", window: "#ffe27a" }
      : lit ? { far: "#27307c", near: "#171d5c", leaf: "#1d6b6f", accent: "#e8527e", gold: "#ffb53d", window: "#ffe27a" }
      : { far: "#5a8be0", near: "#2f55b5", leaf: "#1fa67a", accent: "#ff5d7d", gold: "#ffb01f", window: "#d6ecff" };
    THINGS.forEach(({ at, draw }, i) => {
      const own = part(grow, i * 0.03, i * 0.03 + 0.55); if (own <= 0 || bend < 0.9) return;
      // Out of the ground, a little too far, and back.
      const up = isStill ? 1 : 1 + 2.2 * (own - 1) ** 3 + 1.2 * (own - 1) ** 2, spot = this.spot(at, 3); if (spot.x < -80 || spot.x > W + 80) return;
      const far = Math.abs(at - this.at.latitude), own2 = part(this.sway, Math.min(0.5, far * 0.05), 1), lean = own2 > 0 && own2 < 1 ? Math.sin(own2 * 30) * (1 - own2) ** 2 * Math.min(0.05, 0.008 * this.at.magnitude) : 0;
      c.save(); c.translate(spot.x, spot.y); c.rotate(spot.a); c.transform(1, 0, lean, Math.max(0, up), 0, 0); draw(c, p); c.restore();
    });
  }
  wavesOf(dot) {
    const { c, wave } = this, g0 = this.t < 1 ? null : wave;
    if (g0 === null) return;
    const p = this.pos(this.at); for (const late of [0, 0.12, 0.24]) { const g = part(g0, late, late + 0.7); if (g > 0 && g < 1) { c.lineWidth = 6 * (1 - g) + 1; this.circle(p.x, p.y, 10 + ease(g) * 380, null, (1 - g) * 0.9, GLOW[depthOf(this.at.depth)]); } }
  }
  inside(show, dot, bend) {
    const { c, t } = this, first = savedAt - 365 * 86400, rest = part(t, 0.82, 1);
    c.save(); c.globalAlpha = rest * 0.8; c.setLineDash([1.5, 6]); c.lineCap = "round"; c.lineWidth = 1.5; c.strokeStyle = "#aeb4ff";
    for (const d of [5, 10, 15, 20]) { const down = 34 + (d / DEEPEST) * 300; c.beginPath(); c.arc(195, TOP + R, R - down, -Math.PI / 2 - 0.255, -Math.PI / 2 + 0.4); c.stroke(); this.text(`${d} km`, 10, TOP + R - Math.sqrt((R - down) ** 2 - 175 ** 2) + 5, "#d5d9ff"); c.globalAlpha = rest * 0.8; }
    c.restore();
    for (const q of this.sorted ??= this.quakes.toSorted((a, b) => b.magnitude - a.magnitude)) {
      if (q === this.at) continue; const age = clamp((q.time - first) / (savedAt - first)) * 0.7, own = ease(part(show, age, age + 0.3)); if (own <= 0) continue;
      const p = this.pos(q); if (p.x < -30 || p.x > W + 30) continue; c.lineWidth = 1; this.circle(p.x, p.y, size(q.magnitude) * own, GLOW[depthOf(q.depth)], 0.9, LAYERS[2][1]);
    }
    const p = t < 1 ? dot : this.pos(this.at), r = t < 1 ? dot.r : size(this.at.magnitude), glow = GLOW[t < 0.6 ? 0 : depthOf(this.at.depth)];
    if (rest > 0) { const g = this.spot(this.at.latitude, 8); c.globalAlpha = rest; c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y - r - 7); c.lineTo(g.x, g.y); c.stroke(); this.circle(p.x, p.y, r + 16, glow, 0.2 * rest); c.lineWidth = 2; this.circle(p.x, p.y, r + 6, null, rest, "#fff"); }
    this.circle(p.x, p.y, r, glow);
  }
}
