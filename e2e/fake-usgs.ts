// Stands in for USGS and the services of countries, so the browser tests see the same earthquakes every time.
import { createServer } from "node:http";

const DAY = 86_400;

function quake(
  id: string,
  magnitude: number,
  secondsAgo: number,
  [longitude, latitude, depth]: number[],
  place: string,
  felt = 0,
) {
  return {
    id,
    properties: { mag: magnitude, time: Date.now() - secondsAgo * 1000, place, felt },
    geometry: { coordinates: [longitude, latitude, depth] },
  };
}

const usual = () => [
  quake("quiet_1", 4.4, 2.3 * DAY, [95.62, 16.95, 10], "16 km S of Nyaungdon, Burma (Myanmar)", 3),
  quake("thai_1", 4.6, 1.5 * DAY, [98.36, 19.47, 10], "12 km N of Pai, Thailand", 41),
  quake("japan_1", 5.3, 5 * 3600, [141.9, 38.2, 40], "60 km ESE of Ishinomaki, Japan", 60),
  quake("fiji_1", 5.6, 8 * 3600, [-178.9, -18, 560], "20 km N of Tubou, Fiji"),
  quake("quiet_2", 4.9, 9.3 * DAY, [94.9, 24.1, 107], "40 km E of W?ngjing, India"),
];
const answers: Record<string, () => object[]> = {
  "/quiet": usual,
  "/strong": () => [quake("strong_1", 7.7, 480, [95.92, 22, 10], "Burma (Myanmar)", 1200), ...usual()],
  // A second earthquake is listed from 70 seconds after the start.
  "/arrival": () =>
    process.uptime() > 70
      ? [quake("new_1", 5.1, 300, [96.1, 20.5, 12], "20 km W of Taunggyi, Burma"), ...usual()]
      : usual(),
};

/** TMD: a weak one that only it lists, the one that USGS has too, and one far away. */
const thai: [secondsAgo: number, magnitude: number, latitude: number, longitude: number][] = [
  [3 * 3600, 2.1, 14.48, 98.878],
  [1.5 * DAY - 9, 4.4, 19.5, 98.3],
  [6 * DAY, 3.9, 11.037, 95.302],
];
const clock = (secondsAgo: number) =>
  new Date(Date.now() - secondsAgo * 1000).toISOString().slice(0, 19).replace("T", " ");
const feed = () =>
  `<rss><channel>${thai
    .map(
      ([ago, magnitude, latitude, longitude]) =>
        `<item><geo:lat>${latitude}</geo:lat><geo:long>${longitude}</geo:long><tmd:depth>5</tmd:depth>` +
        `<tmd:magnitude>${magnitude}</tmd:magnitude><tmd:time>${clock(ago)} UTC</tmd:time></item>`,
    )
    .join("")}</channel></rss>`;
const year = () => ({
  DailyEarthquakes: [...thai, [400 * DAY, 2.2, 19.4, 98.3] as const].map(([ago, magnitude, latitude, longitude]) => ({
    DateTimeUTC: `${clock(ago)}.000`,
    Magnitude: String(magnitude),
    Depth: "5",
    Latitude: String(latitude),
    Longitude: String(longitude),
  })),
});

const ago = (secondsAgo: number) => new Date(Date.now() - secondsAgo * 1000);
/** One that people felt, the one that USGS has too, and the first report of the first, without its place. */
const jma = () => {
  // Japan is 9 hours ahead.
  const at = (secondsAgo: number) =>
    `${ago(secondsAgo - 9 * 3600)
      .toISOString()
      .slice(0, 16)}:00+09:00`;
  return [
    { eid: "20260101000001", ctt: "3", at: at(2 * 3600), cod: "+32.4+130.5-10000/", mag: "2.3", ift: "発表" },
    { eid: "20260101000001", ctt: "2", at: at(2 * 3600), cod: "", mag: "", ift: "発表" },
    { eid: "20260101000002", ctt: "1", at: at(5 * 3600), cod: "+38.3+141.9-50000/", mag: "5.1", ift: "発表" },
  ];
};
const geonet = () => ({
  features: [
    {
      properties: { publicid: "2026p000001", eventtype: "earthquake", origintime: ago(4000), magnitude: 3.2, depth: 8 },
      geometry: { coordinates: [173.58, -42.16] },
    },
  ],
});
const bmkg = () => ({
  Infogempa: {
    gempa: [
      { DateTime: ago(1.2 * 3600), Coordinates: "-6.9,107.6", Magnitude: "2.9", Kedalaman: "5 km" },
      { DateTime: ago(30 * 3600), Coordinates: "-3.12,127.17", Magnitude: "5.2", Kedalaman: "10 km" },
    ],
  },
});
const services: Record<string, () => unknown> = { "/jma": jma, "/geonet": geonet, "/bmkg": bmkg };

createServer((request, response) => {
  const { pathname, searchParams } = new URL(request.url!, "http://localhost");
  if (pathname === "/tmd-feed") return response.end(feed());
  if (pathname === "/tmd-year") return response.end(JSON.stringify(year()));
  const service = services[pathname];
  if (service) return response.end(JSON.stringify(service()));
  const answer = answers[pathname];
  if (!answer) return response.writeHead(503).end();
  if (searchParams.has("eventid")) {
    // The first report of quiet_1 had another id.
    if (searchParams.get("eventid") !== "first_id") return response.writeHead(404).end();
    return response.setHeader("content-type", "application/json").end(JSON.stringify(usual()[0]));
  }
  return response.setHeader("content-type", "application/json").end(JSON.stringify({ features: answer() }));
}).listen(5210);
