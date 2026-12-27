// The prototype. Every choice is in the address, so each state can be opened again.
import { nearestTown } from "/src/core/find-towns.ts";
import { distanceKm, KM_PER_DEGREE } from "/src/core/geo.ts";
import { depthKind } from "/src/core/depth.ts";
import { MYANMAR } from "/src/regions/myanmar/region.ts";
import { fromRow } from "/src/data/history.ts";
import { wordsFor } from "/src/words/words.ts";
import history from "/src/regions/myanmar/history.json" with { type: "json" };
import land from "/src/regions/myanmar/land.json" with { type: "json" };
import { WORDS } from "./words.js";
import { AFTER, BEFORE, DURING, PLACES, SAFETY } from "./safety-text.js";

const [english, burmese] = ["en", "my"].map((lang) => wordsFor(lang, MYANMAR));
const quakes = history.earthquakes.map(fromRow).sort((a, b) => b.time - a.time);
const now = history.savedAt;
const YEAR = 365.25 * 86400;
const params = new URLSearchParams(location.search);
const state = {
  screen: "near", lang: "en", header: "low", when: "usual", town: "", place: "", radius: "100", period: "1y", sort: "newest",
  reports: "many", answer: "", sent: "",
  ...Object.fromEntries(params),
};
/** "Use my location" is only pretended here, so the browser does not ask. */
const PRETEND = { inside: { latitude: 21.6, longitude: 96.13 }, far: { latitude: 13.75, longitude: 100.5 } };

const DEMO = {
  screen: ["Screen", { near: "Near me", safety: "What to do", felt: "Did you feel it?" }],
  lang: ["Language", { en: "English", my: "Burmese" }],
  header: ["Menu on a phone", { two: "A. Second line", low: "B. Bar at the bottom" }],
  when: ["Day", { usual: "Usual", strong: "After a strong earthquake" }],
  place: ["Pretend my location is", { "": "not used", inside: "in Myanmar", far: "far away", denied: "refused" }, "near"],
  reports: ["Reports (made up)", { many: "Many", few: "One", none: "None", down: "Not available" }, "felt"],
};
const ICONS = {
  now: '<path d="M22 12h-2.5a2 2 0 0 0-1.9 1.5L15.2 21.8a.25.25 0 0 1-.5 0L9.2 2.2a.25.25 0 0 0-.5 0L6.4 10.5A2 2 0 0 1 4.5 12H2"/>',
  near: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  history: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  safety: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.200-2.700a1.200 1.200 0 0 1 1.500 0C14.500 3.800 17 5 19 5a1 1 0 0 1 1 1z"/>',
  locate: '<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

let t, w, L;
const both = (pair) => pair[L];
const options = (list, chosen) => Object.entries(list).map(([value, text]) => `<option value="${value}"${value === chosen ? " selected" : ""}>${text}</option>`).join("");
const choice = (name, list, label) =>
  `<fieldset class="choice"><legend class="sr">${label}</legend>${Object.entries(list).map(([value, text]) => `<label><input type="radio" name="${name}" value="${value}"${state[name] === value ? " checked" : ""}>${text}</label>`).join("")}</fieldset>`;
/** Burmese lines break between phrases only. */
const phrases = (text) => (L ? text.split(" ").map((part) => `<span class="phrase">${part}</span>`).join(" ") : text);
const townField = (label, hint = "") => {
  const named = MYANMAR.towns.map(({ name }) => [name, t.town(name)]);
  return `<div class="field"><label for="town">${label}</label><input id="town" list="towns" autocomplete="off" placeholder="${w.near.typeTown}" value="${state.town ? t.town(state.town) : ""}">${hint && `<span class="small soft">${hint}</span>`}<datalist id="towns">${named.map(([, own]) => `<option value="${own}">`).join("")}</datalist></div>`;
};

function top(content) {
  const links = { now: t.site.now, near: w.nav.near, history: t.site.history, safety: w.nav.safety };
  const current = state.screen === "felt" ? "" : state.screen;
  const list = (withIcons) =>
    Object.entries(links).map(([key, text]) => `<a href="#" data-go="${key}"${key === current ? ' aria-current="page"' : ""}>${withIcons ? icon(key) : ""}${text}</a>`).join("");
  const isAlarm = state.when === "strong" && state.screen === "felt";
  return `<div class="${isAlarm ? "alarm" : ""}"><header><div class="wrap"><a class="name" href="#">${t.site.name}</a><nav aria-label="${t.site.menu}">${list(false)}</nav><a href="#" data-set="lang" data-value="${L ? "en" : "my"}" lang="${L ? "en" : "my"}">${(L ? english : burmese).site.language}</a></div></header>${content}</div>`;
}
const bottom = () => {
  const links = { now: t.site.now, near: w.nav.near, history: t.site.history, safety: w.nav.safety };
  return `<div class="wrap"><footer><p style="max-width:80ch">${t.site.footer}</p></footer></div><nav class="bar" aria-label="${t.site.menu}">${Object.entries(links).map(([key, text]) => `<a href="#" data-go="${key}"${key === state.screen ? ' aria-current="page"' : ""}>${icon(key)}${text}</a>`).join("")}</nav>`;
};

/* Near me */
function near() {
  const n = w.near;
  const town = MYANMAR.towns.find(({ name }) => name === state.town);
  const point = PRETEND[state.place] ?? town;
  const isFar = point && !nearestTown(MYANMAR.towns, point);
  const radius = Number(state.radius);
  const name = PRETEND[state.place] ? n.you : town && t.town(town.name);
  const from = { "1y": now - YEAR, "10y": now - 10 * YEAR, all: -Infinity }[state.period];
  const around = point ? quakes.filter((quake) => quake.time >= from).map((quake) => ({ quake, km: distanceKm(point, quake) })).filter(({ km }) => km <= radius) : [];
  const nearest = around.reduce((best, each) => (!best || each.km < best.km ? each : best), null);
  const latest = around[0];
  const order = { nearest: (a, b) => a.km - b.km, newest: (a, b) => b.quake.time - a.quake.time, strongest: (a, b) => b.quake.magnitude - a.quake.magnitude }[state.sort];
  const period = n.periods[state.period];

  const title = !point || isFar ? n.ask : latest ? n.latest(t.page.km(latest.km), name) : n.none(radius, name, period);
  const text = !point || isFar ? n.askText : latest ? `${t.describeQuake(latest.quake)}${L ? "။" : "."} ${t.page.when(latest.quake.time, t.timeAgo(latest.quake.time, now))}<br>${around.length === 1 ? n.onlyOne(period) : n.nearest(period, t.page.km(nearest.km), t.describeQuake(nearest.quake), t.formatDay(nearest.quake.time))}` : n.noneText;
  const wider = { 50: 100, 100: 200 }[radius];
  const problem = state.place === "denied" ? [n.denied, n.deniedText] : isFar ? [n.far, n.farText] : null;

  return `${top("")}<main class="wrap">
    <section class="banner"><h1>${phrases(title)}</h1><p>${text}</p>${point && !isFar && !nearest && wider ? `<p><button class="button" data-set="radius" data-value="${wider}">${n.wider(wider)}</button></p>` : ""}</section>
    <div class="where">${townField(n.town)}<button class="button" data-locate>${icon("locate")}${n.locate}</button><p class="privacy">${phrases(n.privacy)}</p></div>
    ${problem ? `<div class="notice" role="status"><h3>${problem[0]}</h3><p>${problem[1]}</p></div><div style="height:3rem"></div>` : ""}
    ${point && !isFar ? `
      <div class="tools"><div class="set"><span class="label">${n.radius}</span>${choice("radius", { 50: t.plain(50), 100: t.plain(100), 200: t.plain(200) }, n.radius)}</div>
      <div class="set"><span class="label">${n.period}</span>${choice("period", t.now.periods, n.period)}</div></div>
      <div id="nearplot"></div>
      <div class="legend">${["shallow", "middle", "deep"].map((kind) => `<span><i style="background:var(--${kind})"></i>${t.common.depths[kind]}</span>`).join("")}</div>
      ${around.length ? `<div class="listhead"><h2>${phrases(n.count(around.length, radius))}</h2>${choice("sort", n.sorts, n.sort)}</div>
      <ol style="padding-bottom:3rem">${around.sort(order).slice(0, 12).map(({ quake, km }) => `<li><a class="row" href="#" data-go="felt"><b>${t.magnitude(quake.magnitude)}</b><span>${phrases(t.place(quake.place))}<small>${t.formatDay(quake.time)}${L ? "၊" : ","} ${t.depthOf(quake.depth)}</small></span><span><b>${t.number(Math.round(km))}</b><small>${L ? "ကီလိုမီတာ" : "km"}</small></span></a></li>`).join("")}</ol>` : '<div style="height:3rem"></div>'}` : ""}
  </main>${bottom()}`;

}
/** Called after the page is drawn, because it needs the width. */
function drawNear() {
  const box = document.getElementById("nearplot");
  if (!box) return;
  const point = PRETEND[state.place] ?? MYANMAR.towns.find(({ name }) => name === state.town);
  const radius = Number(state.radius), width = box.clientWidth, narrow = width < 700;
  const side = narrow ? Math.round(width * 0.54) : Math.min(560, Math.round(width * 0.42)), ticks = 30;
  const reach = radius * 1.16, perLatitude = (side / (2 * reach)) * KM_PER_DEGREE, perLongitude = perLatitude * Math.cos((point.latitude * Math.PI) / 180);
  const x = (longitude) => side / 2 + (longitude - point.longitude) * perLongitude, y = (latitude) => side / 2 - (latitude - point.latitude) * perLatitude;
  const left = side + (narrow ? 14 : 48), right = width - (narrow ? 10 : 90);
  const start = { "1y": now - YEAR, "10y": now - 10 * YEAR, all: Date.UTC(1900, 0, 1) / 1000 }[state.period];
  const timeX = (time) => left + ((time - start) / (now - start)) * (right - left);
  const shown = quakes.filter((quake) => quake.time >= start && distanceKm(point, quake) <= radius).sort((a, b) => b.magnitude - a.magnitude);
  const r = (magnitude) => (narrow ? 1.3 : 2) * 1.6 ** (magnitude - 3.6) + 0.6;
  const dots = shown.map((quake) => { const kind = quake.depth === null ? "shallow" : depthKind(quake.depth); return [x(quake.longitude), timeX(quake.time)].map((cx) => `<circle class="dot ${kind}" cx="${cx.toFixed(1)}" cy="${y(quake.latitude).toFixed(1)}" r="${r(quake.magnitude).toFixed(1)}"/>`).join(""); }).join("");
  const latest = shown.reduce((best, quake) => (!best || quake.time > best.time ? quake : best), null);
  const others = MYANMAR.cities.filter((city) => city.name !== state.town && distanceKm(point, city) < radius && Math.abs(y(city.latitude) - side / 2) > 20)
    .filter((city, i, list) => list.slice(0, i).every((other) => Math.abs(y(other.latitude) - y(city.latitude)) > 18));
  const lines = [[point, PRETEND[state.place] ? w.near.yourPlace : t.town(state.town), true], ...others.map((city) => [city, t.town(city.name), false])]
    .map(([place, name, isMe]) => { const py = y(place.latitude), px = x(place.longitude);
      return `<line x1="${px}" x2="${right}" y1="${py}" y2="${py}" stroke="var(--${isMe ? "ink" : "line"})" stroke-width="${isMe ? 1.5 : 1}"/><rect x="${px - 3.5}" y="${py - 3.5}" width="7" height="7" fill="var(--ink)"/>`; }).join("");
  const labels = [[point, PRETEND[state.place] ? w.near.yourPlace : t.town(state.town), true], ...others.map((city) => [city, t.town(city.name), false])]
    .map(([place, name, isMe]) => `<text x="${narrow ? left : width}" y="${y(place.latitude) + (narrow ? -5 : 5)}" text-anchor="${narrow ? "start" : "end"}"${isMe ? ' style="font-weight:700"' : ""}>${name}</text>`).join("");
  const years = state.period === "all" ? (narrow ? [1900, 1960, 2020] : [1900, 1920, 1940, 1960, 1980, 2000, 2020]) : state.period === "10y" ? (narrow ? [2018, 2022, 2026] : [2018, 2020, 2022, 2024, 2026]) : [];
  const marks = years.length ? years.map((year) => [Date.UTC(year, 0, 1) / 1000, t.plain(year)])
    : (narrow ? [1, 5, 9] : [1, 3, 5, 7, 9, 11]).map((month) => { const date = new Date(now * 1000); const year = date.getUTCFullYear() - (month > date.getUTCMonth() ? 1 : 0); return [Date.UTC(year, month, 1) / 1000, t.shortMonth(month)]; });
  box.innerHTML = `<svg class="plot" height="${side + ticks}" viewBox="0 0 ${width} ${side + ticks}" role="img" aria-label="${w.near.map}">
    <clipPath id="m"><rect width="${side}" height="${side}"/></clipPath>
    <g clip-path="url(#m)"><path d="${land.path}" fill="var(--land)" transform="matrix(${perLongitude} 0 0 ${-perLatitude} ${x(0)} ${y(0)})"/></g>
    ${lines}<circle cx="${side / 2}" cy="${side / 2}" r="${(radius / reach) * side / 2}" fill="none" stroke="var(--control)" stroke-width="1.5" stroke-dasharray="5 4"/>
    ${dots}${latest ? [x(latest.longitude), timeX(latest.time)].map((cx) => `<circle cx="${cx}" cy="${y(latest.latitude)}" r="${r(latest.magnitude) + 4}" fill="none" stroke="var(--ink)" stroke-width="2"/>`).join("") : ""}
    ${labels}${marks.map(([time, text]) => (timeX(time) < left ? "" : `<text x="${timeX(time)}" y="${side + 22}" text-anchor="middle" style="fill:var(--soft)">${text}</text>`)).join("")}</svg>`;
}

/* What to do */
const TABLE = '<path d="M22 66H178M34 66V150M166 66V150" stroke-width="7"/>';
const GROUND = '<path d="M6 151H194" stroke-width="3" stroke="var(--control)"/>';
const FIGURES = [
  // On hands and knees.
  `${GROUND}<circle cx="146" cy="82" r="13" fill="var(--ink)" stroke="none"/><path d="M126 96L70 100" stroke-width="20"/><path d="M125 98L130 145H140" stroke-width="10"/><path d="M69 102L72 145H42" stroke-width="12"/>`,
  // Curled up under the table, arms over the neck.
  `${GROUND}${TABLE}<path d="M112 105Q88 88 74 124" stroke-width="20"/><circle cx="128" cy="121" r="13" fill="var(--ink)" stroke="none"/><path d="M75 126L100 144H62" stroke-width="12"/><path d="M110 104L132 98L143 114" stroke-width="8" stroke="var(--page)"/><path d="M110 104L132 98L143 114" stroke-width="6"/>`,
  // One hand holds the leg of the table.
  `${GROUND}${TABLE}<path d="M108 105Q84 88 70 124" stroke-width="20"/><circle cx="122" cy="120" r="13" fill="var(--ink)" stroke="none"/><path d="M71 126L96 144H58" stroke-width="12"/><path d="M108 103L138 97L163 108" stroke-width="8"/><circle cx="165" cy="108" r="8" fill="var(--ink)" stroke="var(--page)" stroke-width="3"/>`,
];
function safety() {
  const s = SAFETY;
  const advice = (list) => `<ul class="advice">${list.map(([en, my, enText, myText]) => `<li><h3>${phrases(L ? my : en)}</h3><p>${phrases(L ? myText : enText)}</p></li>`).join("")}</ul>`;
  const part = (id, title, list) => `<section class="part" id="${id}"><h2>${phrases(both(title))}</h2>${advice(list)}</section>`;
  return `${top("")}<main class="wrap">
    <nav class="jump" aria-label="${w.skipTo}">${[["now", s.jumpNow], ["after", s.jumpAfter], ["before", s.jumpBefore]].map(([id, text]) => `<a class="link" href="#${id}">${both(text)}</a>`).join("")}</nav>
    <section class="banner" id="now" style="padding-bottom:0"><h1 class="huge">${phrases(both(DURING.title))}</h1></section>
    <ol class="steps">${DURING.steps.map(([en, my, enText, myText], i) => `<li><svg viewBox="0 50 200 106" fill="none" stroke="var(--ink)" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FIGURES[i]}</svg><div><h2>${L ? my : en}</h2><p>${phrases(L ? myText : enText)}</p></div></li>`).join("")}</ol>
    <p class="big" style="max-width:56ch;padding-bottom:1.5rem">${phrases(both(DURING.lead))}</p>
    <section class="except"><h3>${phrases(both(DURING.exception))}</h3><p class="big">${phrases(DURING.exception[2 + L])}</p></section>
    ${part("places", s.places, PLACES)}${part("after", s.after, AFTER)}${part("before", s.before, BEFORE)}
    <section class="sources"><h3>${both(s.sources)}</h3><p>${both(s.sourcesText)}</p>
      <p style="display:flex;flex-wrap:wrap;gap:0 1.5rem"><a class="link" href="https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf">Red Cross (IFRC)</a><a class="link" href="https://www.unicef.org/myanmar/my/ParentingHub/earthquake-safety-information">${both(s.unicef)}</a><a class="link" href="https://www.ready.gov/earthquakes">Ready.gov</a><a class="link" href="https://www.earthquakecountry.org/dropcoverholdon/">Earthquake Country Alliance</a></p><p>${both(s.offline)}</p></section>
  </main>${bottom()}`;
}

/* Did you feel it? */
const meter = (level) => `<svg class="meter" viewBox="0 0 36 24" aria-hidden="true">${[1, 2, 3, 4, 5].map((step) => `<rect${step <= level ? ' class="on"' : ""} x="${(step - 1) * 7.5}" y="${20 - step * 3.6}" width="5.5" height="${step * 3.6 + 2}"/>`).join("")}</svg>`;
const strongQuake = quakes.find(({ magnitude }) => magnitude >= 7.6);
const usualQuake = quakes.filter(({ time }) => time > now - 30 * 86400).sort((a, b) => b.magnitude - a.magnitude)[0];
/** Made up. The real numbers will come from visitors. */
function madeUp(quake) {
  if (state.reports === "few") return [{ town: nearestTown(MYANMAR.towns, quake) ?? MYANMAR.towns[0], count: 1, level: null }];
  if (state.reports !== "many") return [];
  const isStrong = quake === strongQuake;
  return MYANMAR.cities.map((town) => ({ town, km: distanceKm(town, quake) })).filter(({ km }) => km < (isStrong ? 700 : 420)).sort((a, b) => a.km - b.km).slice(0, 8)
    .map(({ town, km }, i) => { const count = [31, 24, 12, 9, 5, 4, 2, 1][i] * (isStrong ? 3 : 1); return { town, count, level: count < 3 ? null : Math.max(0, Math.round((isStrong ? 5.4 : 3.2) - km / (isStrong ? 170 : 130))) }; });
}
function felt() {
  const f = w.felt, isStrong = state.when === "strong", quake = isStrong ? strongQuake : usualQuake;
  const list = madeUp(quake), total = list.reduce((sum, { count }) => sum + count, 0);
  const seen = isStrong ? quake.time + 40 * 60 : now;
  const banner = `<div class="wrap"><section class="banner"><h1 class="${isStrong ? "huge" : ""}">${phrases(t.describeQuake(quake))}</h1><p>${t.page.when(quake.time, t.timeAgo(quake.time, seen))}</p>${isStrong ? `<p><a class="button" href="#" data-go="safety">${w.safetyLink}</a></p>` : ""}</section></div>`;
  const sent = `<div class="notice" role="status"><h3>${f.thanks}</h3><p>${f.answers[state.answer]?.[0] ?? ""}${L ? "၊" : ","} ${state.town ? t.town(state.town) : ""}</p>${state.answer === "5" ? `<p><a class="link" href="#" data-go="safety" style="color:var(--ink);font-weight:640">${f.damage}</a></p>` : ""}<button class="link" data-set="sent" data-value="">${f.undo}</button></div>
    <p style="margin-top:1rem"><a class="link" href="https://earthquake.usgs.gov/earthquakes/eventpage/${quake.id}/tellus">${f.usgs}</a><br><span class="soft">${f.usgsText}</span></p>`;
  const form = `<p class="soft" style="margin-top:.5rem;max-width:52ch">${f.text}</p>
    <form id="report" novalidate><fieldset class="answers"><legend class="sr">${f.title}</legend>${f.answers.map(([name, text], i) => `<label class="answer"><input type="radio" name="answer" value="${i}"${state.answer === String(i) ? " checked" : ""}>${meter(i)}<span><strong>${name}</strong><small>${phrases(text)}</small></span></label>`).join("")}</fieldset>
    ${townField(f.town, f.townHint)}<p id="problem" class="problem" role="alert" style="margin-top:.75rem"></p>
    <div class="send"><button class="button main">${f.send}</button></div><p class="small soft" style="margin-top:.75rem;max-width:56ch">${f.stored}</p></form>`;
  const result = state.reports === "down" ? `<div class="notice"><h3>${f.down}</h3><p>${f.downText}</p><a class="link" href="https://earthquake.usgs.gov/earthquakes/eventpage/${quake.id}/tellus">${t.page.tellUsgs}</a></div>`
    : total === 0 ? `<div class="notice"><h3>${f.nobody}</h3><p>${f.nobodyText}</p></div>`
    : `<h2>${phrases(state.reports === "few" ? f.few(total) : f.result(total, list.length))}</h2><p class="small soft" style="margin-block:.5rem 1rem;max-width:56ch">${f.unchecked}</p>${state.reports === "many" ? '<div id="feltmap"></div>' : ""}
      <ol style="margin-top:1rem">${list.map(({ town, count, level }) => `<li class="townrow"><div>${level === null ? '<svg class="meter" viewBox="0 0 36 24" aria-hidden="true"><rect x="0" y="12" width="35" height="2"/></svg>' : meter(level)}<span><strong style="font-weight:640">${t.town(town.name)}</strong><br><span class="small soft">${level === null ? f.tooFew : f.answers[level][0]}</span></span></div><span class="soft">${f.reports(count)}</span></li>`).join("")}</ol>`;
  const ask = state.reports === "down" ? "" : `<section><h2>${phrases(f.title)}</h2>${state.sent ? sent : form}</section>`;
  return `${top(banner)}<main class="wrap"><div class="feltgrid"${isStrong ? ' style="border:0"' : ""}>${ask}<section>${result}</section></div></main>${bottom()}`;
}
function drawFelt() {
  const box = document.getElementById("feltmap");
  if (!box) return;
  const quake = state.when === "strong" ? strongQuake : usualQuake, list = madeUp(quake);
  const width = box.clientWidth, height = Math.min(520, width * 1.05);
  const points = [quake, ...list.map(({ town }) => town)], lats = points.map((p) => p.latitude), lons = points.map((p) => p.longitude);
  const middle = { latitude: (Math.max(...lats) + Math.min(...lats)) / 2, longitude: (Math.max(...lons) + Math.min(...lons)) / 2 };
  const squeeze = Math.cos((middle.latitude * Math.PI) / 180);
  const scale = Math.min((height - 110) / (Math.max(...lats) - Math.min(...lats)), (width - 150) / ((Math.max(...lons) - Math.min(...lons)) * squeeze));
  const x = (longitude) => width / 2 + (longitude - middle.longitude) * scale * squeeze, y = (latitude) => height / 2 + 14 - (latitude - middle.latitude) * scale;
  const kind = quake.depth === null ? "shallow" : depthKind(quake.depth), r = 2 * 1.6 ** (quake.magnitude - 3.6);
  const bars = list.map(({ town, level }) => { const px = x(town.longitude), py = y(town.latitude);
    return level === null ? `<rect x="${px - 3}" y="${py - 3}" width="6" height="6" fill="var(--page)" stroke="var(--ink)" stroke-width="1.5"/>`
      : `<rect x="${px - 4.5}" y="${py - 3 - level * 9}" width="9" height="${3 + level * 9}" fill="var(--ink)" stroke="var(--page)" stroke-width="1.5"/>`; }).join("");
  const labels = list.map(({ town }) => { const isTight = list.some(({ town: other }) => other !== town && x(other.longitude) > x(town.longitude) && x(other.longitude) - x(town.longitude) < 70 && Math.abs(y(other.latitude) - y(town.latitude)) < 40);
    return `<text x="${x(town.longitude) + (isTight ? -9 : 9)}" y="${y(town.latitude) + 4}" text-anchor="${isTight ? "end" : "start"}">${t.town(town.name)}</text>`; }).join("");
  box.innerHTML = `<svg class="plot" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${w.felt.map}"><clipPath id="f"><rect width="${width}" height="${height}"/></clipPath>
    <g clip-path="url(#f)"><path d="${land.path}" fill="var(--land)" transform="matrix(${scale * squeeze} 0 0 ${-scale} ${x(0)} ${y(0)})"/></g>
    <circle class="dot ${kind}" cx="${x(quake.longitude)}" cy="${y(quake.latitude)}" r="${r}"/>${bars}${labels}</svg>`;
}

function render() {
  L = state.lang === "my" ? 1 : 0;
  t = L ? burmese : english;
  w = WORDS[state.lang];
  document.documentElement.lang = state.lang;
  document.body.className = state.header;
  document.getElementById("demo").innerHTML = `<strong>Prototype</strong>${Object.entries(DEMO).filter(([, [, , only]]) => !only || only === state.screen).map(([key, [label, list]]) => `<label>${label} <select data-demo="${key}">${options(list, state[key])}</select></label>`).join("")}`;
  document.getElementById("page").innerHTML = { near, safety, felt }[state.screen]();
  drawNear();
  drawFelt();
}
function set(changes) {
  Object.assign(state, changes);
  window.history.replaceState(null, "", `?${new URLSearchParams(Object.entries(state).filter(([, value]) => value))}`);
  render();
}
const findTown = (text) => MYANMAR.towns.find(({ name }) => [name, t.town(name)].some((own) => own.toLowerCase() === text.trim().toLowerCase()));

document.addEventListener("change", ({ target }) => {
  if (target.dataset.demo) return set({ [target.dataset.demo]: target.value });
  if (target.id === "town") {
    const town = findTown(target.value);
    if (state.screen === "near" && town) return set({ town: town.name, place: "" });
    // The form keeps what was already chosen.
    state.town = town?.name ?? "";
  }
  if (target.type === "radio") {
    if (target.name === "answer") return void (state.answer = target.value);
    set({ [target.name]: target.value });
    document.querySelector(`input[name="${target.name}"]:checked`)?.focus();
  }
});
document.addEventListener("click", (event) => {
  const link = event.target.closest("a, button");
  if (!link) return;
  if (link.getAttribute("href") === "#") event.preventDefault();
  if (link.dataset.set) set({ [link.dataset.set]: link.dataset.value });
  if ("locate" in link.dataset) set({ place: "inside" });
  if (link.dataset.go && ["near", "safety", "felt"].includes(link.dataset.go)) { set({ screen: link.dataset.go, sent: "" }); scrollTo(0, 0); }
});
document.addEventListener("submit", (event) => {
  event.preventDefault();
  const problem = state.answer === "" ? w.felt.needAnswer : state.town === "" ? w.felt.needTown : "";
  if (problem) document.getElementById("problem").textContent = problem;
  else set({ sent: "1" });
});
let width = innerWidth;
addEventListener("resize", () => { if (width !== innerWidth) { width = innerWidth; drawNear(); drawFelt(); } });
render();
