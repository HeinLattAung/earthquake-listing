// Shared by the three prototypes. Prototype code: the product gets its own in step 2.
const DAY = 86400;
const Q = QUAKES.map(([id, mag, time, lon, lat, depth, place, felt]) => ({ id, mag, time, lon, lat, depth, place, felt }));
const BY_ID = new Map(Q.map((q) => [q.id, q]));
const CITIES = [
  ['Myitkyina', 25.38, 97.4], ['Lashio', 22.93, 97.75], ['Hakha', 22.65, 93.61], ['Monywa', 22.11, 95.14],
  ['Mandalay', 21.96, 96.09], ['Taunggyi', 20.78, 97.04], ['Sittwe', 20.15, 92.9], ['Naypyidaw', 19.75, 96.1],
  ['Bago', 17.34, 96.48], ['Yangon', 16.8, 96.16], ['Pathein', 16.78, 94.73], ['Mawlamyine', 16.49, 97.63], ['Dawei', 14.08, 98.19],
].map(([name, lat, lon]) => ({ name, lat, lon }));

const PERIODS = [['1y', '1 year', 365 * DAY], ['10y', '10 years', 3652 * DAY], ['all', 'Since 1900', Infinity]];

// Q is newest first, so everything after `since` is a prefix: find its end with a binary search.
function after(since, until = Infinity) {
  const edge = (t) => { let a = 0, b = Q.length; while (a < b) { const m = (a + b) >> 1; Q[m].time > t ? (a = m + 1) : (b = m); } return a; };
  return Q.slice(until === Infinity ? 0 : edge(until), edge(since));
}

// Myanmar time is UTC+6:30, whatever clock the visitor has.
const part = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Yangon', ...o }).format(t * 1000);
const dateOf = (t, long) => part(t, { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' });
const clock = (t) => part(t, { hour: '2-digit', minute: '2-digit' });
function ago(t, now = NOW) {
  const s = now - t, n = (v, w) => `${v} ${w}${v === 1 ? '' : 's'} ago`;
  if (s < 3600) return n(Math.max(1, Math.round(s / 60)), 'minute');
  if (s < DAY) return n(Math.round(s / 3600), 'hour');
  if (s < 60 * DAY) return n(Math.floor(s / DAY), 'day');
  if (s < 730 * DAY) return n(Math.round(s / (30.44 * DAY)), 'month');
  return n(Math.floor(s / (365.25 * DAY)), 'year');
}
const depthKind = (d) => (d < 30 ? 'shallow' : d < 70 ? 'middle' : 'deep');
const feltText = (n) => (n ? `${n.toLocaleString('en')} ${n === 1 ? 'person' : 'people'} told USGS they felt it.` : 'Nobody has told USGS they felt it.');
const WINDS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
// Some records carry only a country name. Describe those from the nearest large city.
function where(q) {
  if (/^(\d|Near)/.test(q.place)) return q.place.replace('K?ng Tung', 'Kengtung');
  const c = [...CITIES].sort((a, b) => km(a, q) - km(b, q))[0], d = km(c, q);
  const turn = Math.atan2((q.lon - c.lon) * Math.cos((c.lat * Math.PI) / 180), q.lat - c.lat);
  return d < 5 ? `Near ${c.name}` : `${Math.round(d)} km ${WINDS[(Math.round(turn / (Math.PI / 4)) + 8) % 8]} of ${c.name}`;
}
function km(a, b) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const strongest = (list, n) => [...list].sort((a, b) => b.mag - a.mag || b.time - a.time).slice(0, n);
const el = (name, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
};
const landPath = (x, y) => LAND.map((r) => 'M' + r.map(([lo, la]) => `${x(lo, la).toFixed(1)},${y(lo, la).toFixed(1)}`).join('L') + 'Z').join('');
const $ = (s) => document.querySelector(s);
