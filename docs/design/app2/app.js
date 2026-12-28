const { year, strongest, land, savedAt } = DATA;
const K = 28, W = 390, TAU = Math.PI * 2;
/** The colours in use. */
let T;
const CITY = { name: "Chiang Mai", latitude: 18.79, longitude: 98.98 };
const TOWNS = [{ name: "Phuket", latitude: 7.88, longitude: 98.39 }, { name: "Bangkok", latitude: 13.76, longitude: 100.5 }, CITY];
/** Each country gets its own depth. Here nothing in the last year was deeper. */
const DEEPEST = Math.max(20, ...year.map(({ depth }) => depth));
const LAND = new Path2D(land);
const depthOf = (d) => (d < 30 ? 0 : d <= 70 ? 1 : 2);
const colour = (d) => T.dots[depthOf(d)];
const size = (m) => 2.2 + Math.max(0, m - 1) ** 1.6 * 1.55;
const clamp = (x) => Math.min(1, Math.max(0, x));
const part = (t, a, b) => clamp((t - a) / (b - a));
const ease = (x) => 1 - (1 - x) ** 3;
const both = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
const mix = (a, b, x) => a + (b - a) * x;
const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
let slowness = 1, isStrong = false, theme = "cobalt";
function paint() {
  T = { ...THEMES[theme], ...(isStrong ? ALARM : {}) };
  const names = { ground: "ground", ink: "ink", soft: "soft", chosen: "chosen", air: "air", airInk: "air-ink", airSoft: "air-soft", airChosen: "air-chosen", room: "room" };
  for (const [key, name] of Object.entries(names)) document.body.style.setProperty(`--${name}`, T[key]);
  for (const button of document.querySelectorAll(".themes button")) button.setAttribute("aria-pressed", button.dataset.theme === theme);
}

const place = (q) => q.place.replace(/, [^,]+$/, "").replace(/^Near /, "near ").replace(/^(\d+) km ([\w-]+) of/, (_, far, side) => `${far}\u00a0km ${side.replace("-", "\u2011")} of`);
const title = (q) => `Magnitude ${q.magnitude.toFixed(1)}${/^\d/.test(place(q)) ? "," : ""} ${place(q)}`;
const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" });
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });
const when = (q) => `${day.format(q.time * 1000)} at ${clock.format(q.time * 1000)} Thai time`;
function km(a, b) {
  const r = Math.PI / 180, h = Math.sin(((b.latitude - a.latitude) * r) / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(((b.longitude - a.longitude) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

/** The icon of the app, drawn for one earthquake: the line is the ground, the dot hangs at its depth. */
function glyph(q, light, planet) {
  const r = Math.min(9, 2 + size(q.magnitude) * 0.55), y = 8 + r + Math.sqrt(Math.min(1, q.depth / 200)) * (42 - 2 * r - 8);
  const ink = light ? T.airInk : T.ink, dot = (planet ? GLOW : light ? T.marks : T.dots)[depthOf(q.depth)];
  return `<svg width="44" height="50" aria-hidden="true"><path d="M2 5H42" stroke="${ink}" stroke-width="3"/><path d="M22 6V${y - r}" stroke="${ink}" opacity=".45"/><circle cx="22" cy="${y}" r="${r}" fill="${dot}"/></svg>`;
}

class Phone {
  constructor(box) {
    this.box = box; this.kind = box.dataset.kind; box.classList.add(this.kind);
    this.H = this.kind === "ground" ? 700 : 800;
    this.reset(); box.addEventListener("click", () => this.t < 1 && (this.skip = true));
  }
  reset() {
    cancelAnimationFrame(this.frame);
    this.quakes = isStrong ? [strongest, ...year] : year;
    this.at = this.quakes[0]; this.box.classList.toggle("strong", isStrong);
    const words = `<h3 class="say"></h3><p class="when soft"></p><p class="far"></p>`;
    const list = `<div class="list"><h3>Latest earthquakes</h3>${this.quakes.slice(0, 12).map((q, i) => `<button class="row" data-i="${i}">${glyph(q, this.kind === "map", this.kind === "planet")}<span><b>${place(q).replace(/^./, (c) => c.toUpperCase())}</b><small>${day.format(q.time * 1000)}, ${Math.round(q.depth)}\u00a0km deep</small></span><span class="m">${q.magnitude.toFixed(1)}</span></button>`).join("")}</div>`;
    const where = `<div class="where"><b>Thailand</b><span>Change country</span></div>`;
    const bar = `<div class="bar"><span class="on">Now</span><span>Near me</span><span>History</span><span>What to do</span></div>`;
    this.sorted = null; this.box.innerHTML = this.kind !== "map"
      ? `<div class="scroll"><div class="air">${where}${words}</div><canvas></canvas>${list}</div>${bar}`
      : `<div class="scroll"><canvas></canvas>${where}<div class="sheet"><div>${words}</div>${list}</div></div>${bar}`;
    this.canvas = this.box.querySelector("canvas"); const s = Math.max(2, devicePixelRatio);
    Object.assign(this.canvas, { width: W * s, height: this.H * s }); this.canvas.style.height = `${this.H}px`;
    this.c = this.canvas.getContext("2d"); this.c.scale(s, s);
    this.canvas.onclick = (e) => this.t >= 1 && this.touch(e.offsetX, e.offsetY);
    for (const row of this.box.querySelectorAll(".row")) row.onclick = () => { this.choose(this.quakes[row.dataset.i]); this.box.querySelector(".scroll").scrollTo({ top: 0, behavior: isStill ? "auto" : "smooth" }); };
    this.say(); this.skip = isStrong || isStill; this.t = 0; this.shown = 1; this.play();
  }
  say() {
    const $ = (s) => this.box.querySelector(s);
    $(".say").textContent = title(this.at); $(".when").textContent = when(this.at);
    $(".far").textContent = `${km(this.at, CITY)}\u00a0km from ${CITY.name}, ${Math.round(this.at.depth)}\u00a0km deep`;
    for (const row of this.box.querySelectorAll(".row")) row.setAttribute("aria-pressed", this.quakes[row.dataset.i] === this.at);
  }
  play() {
    const start = performance.now(); this.box.classList.add("wait");
    const step = (now) => {
      this.t = this.skip ? 1 : clamp((now - start) / ((this.lasts ?? 1700) * slowness));
      if (this.t > 0.72) this.box.classList.remove("wait");
      this.draw(); if (this.t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  choose(q) {
    this.before = this.pos(this.at); this.at = q; this.say(); const start = performance.now();
    const step = (now) => { this.shown = isStill ? 1 : clamp((now - start) / 450); this.draw(); if (this.shown < 1) this.frame = requestAnimationFrame(step); };
    cancelAnimationFrame(this.frame); this.frame = requestAnimationFrame(step);
  }
  touch(x, y) {
    let best = null, near = 26;
    for (const q of this.quakes) { const p = this.pos(q), d = Math.hypot(p.x - x, p.y - y) - size(q.magnitude) / 2; if (d < near) [best, near] = [q, d]; }
    if (best) this.choose(best);
  }
  pos(q) {
    if (this.kind === "ground") return { x: 40 + ((q.latitude - 5) / 17) * 334, y: 330 + 22 + (Math.min(q.depth, DEEPEST) / DEEPEST) * 310 };
    return { x: 195 + (q.longitude - 101.2) * K * 0.972, y: 66 + (21.6 - q.latitude) * K };
  }
  circle(x, y, r, fill, alpha = 1, stroke) {
    const { c } = this; c.globalAlpha = alpha; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); } c.globalAlpha = 1;
  }
  text(s, x, y, fill, align = "left", weight = 400, px = 13) { const { c } = this; c.font = `${weight} ${px}px Archivo`; c.fillStyle = fill; c.textAlign = align; c.fillText(s, x, y); }
  /** The first half second is the same in both: the icon, a shock, and the ground trembles. */
  icon(line, move) {
    const { c, t } = this, hit = part(t, 0.06, 0.2), target = this.pos(this.at);
    // The line of the ground trembles and comes to rest.
    const shake = part(t, 0.16, 0.6), strength = shake > 0 && shake < 1 ? 17 * (1 - shake) ** 2 : 0;
    const y0 = mix(290, line, move), thick = mix(26, 3, move);
    const wave = (x) => y0 + strength * Math.cos((x - 195) / 24) * Math.cos(shake * 24) * Math.exp(-(((x - 195) / 150) ** 2));
    const dot = { x: mix(195, target.x, move), y: mix(430, target.y, move), r: mix(58, size(this.at.magnitude), move) * (1 - 0.16 * Math.sin(hit * Math.PI)) };
    for (const late of [0.12, 0.2, 0.28]) { const g = part(t, late, late + 0.4); if (g > 0 && g < 1) { c.lineWidth = 7 * (1 - g) + 1; this.circle(dot.x, dot.y, dot.r + ease(g) * 330, null, 1 - g, T.dots[0]); } }
    return { wave, thick, dot };
  }
  ground(wave, thick, air) {
    const { c } = this;
    if (air > 0) { c.fillStyle = T.air; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); for (let x = W; x >= 0; x -= 5) c.lineTo(x, wave(x)); c.save(); c.closePath(); c.clip(); c.fillRect(0, 330 * (1 - air), W, 500); c.restore(); }
    c.strokeStyle = T.ink; c.lineWidth = thick; c.beginPath(); for (let x = -5; x <= W + 5; x += 5) c.lineTo(x, wave(x)); c.stroke();
  }
  dots(show, from) {
    this.c.lineWidth = 1;
    const list = this.quakes.toSorted((a, b) => b.magnitude - a.magnitude), first = savedAt - 365 * 86400;
    for (const q of list) {
      if (q === this.at) continue; const p = this.pos(q), own = part(show, clamp((q.time - first) / (savedAt - first)) * 0.7, clamp((q.time - first) / (savedAt - first)) * 0.7 + 0.3);
      if (own > 0) this.circle(p.x, from === undefined ? p.y : mix(from, p.y, ease(own)), size(q.magnitude) * ease(own), colour(q.depth), 0.9, T.ground);
    }
  }
  draw() { this.c.clearRect(0, 0, W, this.H); this.c.fillStyle = T.ground; this.c.fillRect(0, 0, W, this.H); this[this.kind === "ground" ? "drawGround" : "drawMap"](); }
  drawGround() {
    const { c, t } = this, move = both(part(t, 0.42, 0.78)), rest = part(t, 0.7, 1), line = 330;
    const { wave, thick, dot } = this.icon(line, move);
    this.ground(wave, thick, ease(part(t, 0.46, 0.8)));
    if (rest > 0) {
      c.globalAlpha = rest; c.lineWidth = 1; c.setLineDash([2, 5]); c.strokeStyle = T.soft;
      for (const d of [5, 10, 15, 20]) { const y = line + 22 + (d / DEEPEST) * 310; c.beginPath(); c.moveTo(44, y); c.lineTo(W, y); c.stroke(); c.globalAlpha = rest; this.text(`${d}`, 12, y + 4, T.soft); }
      c.setLineDash([]); this.text("km", 12, line + 20, T.soft);
      for (const town of TOWNS) { const { x } = this.pos({ ...town, depth: 0 }), own = town === CITY; c.globalAlpha = rest; c.fillStyle = own ? T.airInk : T.airSoft; c.fillRect(x - (own ? 4 : 2), line - (own ? 9 : 5), own ? 8 : 4, own ? 8 : 4); this.text(town.name, x, line - 14, own ? T.airInk : T.airSoft, "center", own ? 600 : 400); }
      this.text("South", 44, this.H - 8, T.soft); this.text("North", W - 12, this.H - 8, T.soft, "right"); c.globalAlpha = 1;
    }
    this.dots(part(t, 0.55, 1), line);
    this.mark(dot, rest, line);
  }
  drawMap() {
    const { c, t } = this, move = both(part(t, 0.42, 0.8)), open = ease(part(t, 0.36, 0.85)), { wave, thick, dot } = this.icon(-20, move);
    if (open > 0) {
      const p = { x: 195 - 101.2 * K * 0.972, y: 66 + 21.6 * K };
      c.save(); c.beginPath(); c.arc(dot.x, dot.y, open * 900, 0, TAU); c.clip(); c.translate(p.x, p.y); c.scale(K * 0.972, -K); c.fillStyle = T.land; c.fill(LAND); c.restore();
    }
    if (move < 1) this.ground(wave, thick, 0);
    this.dots(part(t, 0.5, 1));
    const rest = part(t, 0.75, 1);
    for (const town of TOWNS) { const p = this.pos(town), own = town === CITY; c.globalAlpha = rest; c.fillStyle = own ? T.ink : T.soft; c.fillRect(p.x - 4, p.y - 4, own ? 9 : 6, own ? 9 : 6); this.text(town.name, p.x + 10, p.y + 5, own ? T.ink : T.soft, "left", own ? 600 : 400, 14); c.globalAlpha = 1; }
    this.mark(dot, rest);
  }
  mark(dot, rest, line) {
    const { c } = this, q = this.at; let { x, y } = this.t < 1 ? dot : this.pos(q);
    if (this.t >= 1 && this.shown < 1 && this.before) { const s = both(this.shown); x = mix(this.before.x, x, s); y = mix(this.before.y, y, s); }
    const r = this.t < 1 ? dot.r : size(q.magnitude);
    if (rest > 0) {
      c.globalAlpha = rest; c.strokeStyle = T.ink; c.lineWidth = 1.5; c.beginPath();
      if (line) { c.moveTo(x, y - r - 7); c.lineTo(x, line); }
      else { const p = this.pos(CITY), d = Math.hypot(p.x - x, p.y - y), a = (r + 7) / d; if (d > r + 7) { c.moveTo(x + (p.x - x) * a, y + (p.y - y) * a); c.lineTo(p.x, p.y); } }
      c.stroke(); c.globalAlpha = 1; c.lineWidth = 2; this.circle(x, y, (r + 6) * mix(1.8, 1, ease(rest)), null, rest, T.ink);
      if (this.shown < 1) { c.lineWidth = 2; this.circle(x, y, r + 6 + ease(this.shown) * 44, null, 1 - this.shown, colour(q.depth)); }
    }
    this.circle(x, y, r, this.t < 0.6 ? T.dots[0] : colour(q.depth));
  }
}
document.querySelector(".themes").innerHTML = Object.entries(THEMES).map(([id, { name, air, ground, dots }]) => `<button data-theme="${id}"><svg width="28" height="28" aria-hidden="true"><rect width="28" height="28" rx="6" fill="${ground}"/><path d="M0 9.5V6a6 6 0 0 1 6-6H22a6 6 0 0 1 6 6V9.5Z" fill="${air}"/><circle cx="14" cy="18.5" r="5" fill="${dots[0]}"/></svg>${name}</button>`).join("");
paint();
// Not before every script has run: the planet is in the last one.
const everything = new Promise((done) => addEventListener("DOMContentLoaded", done));
Promise.all([document.fonts.load("600 13px Archivo"), everything]).then(() => {
  const phones = [...document.querySelectorAll(".phone")].map((box) => new (box.dataset.kind === "planet" ? Planet : Phone)(box)); window.phones = phones;
  const skyButton = document.querySelector("#sky"), names = Object.keys(SKIES).slice(0, 4);
  const saySky = () => (skyButton.textContent = `Time of day: ${sky}`); saySky();
  skyButton.onclick = () => { sky = names[(names.indexOf(sky) + 1) % 4]; saySky(); again(); };
  const again = () => { paint(); phones.forEach((phone) => phone.reset()); };
  for (const button of document.querySelectorAll(".themes button")) button.onclick = () => { theme = button.dataset.theme; again(); };
  document.querySelector("#again").onclick = again;
  document.querySelector("#slow").onclick = (e) => { slowness = slowness === 1 ? 4 : 1; e.currentTarget.setAttribute("aria-pressed", slowness > 1); again(); };
  document.querySelector("#strong").onclick = (e) => { isStrong = !isStrong; e.currentTarget.setAttribute("aria-pressed", isStrong); again(); };
});
