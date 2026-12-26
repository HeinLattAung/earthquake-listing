// Stands in for USGS, so the browser tests see the same earthquakes every time.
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

createServer((request, response) => {
  const { pathname, searchParams } = new URL(request.url!, "http://localhost");
  const answer = answers[pathname];
  if (!answer) return response.writeHead(503).end();
  if (searchParams.has("eventid")) {
    // The first report of quiet_1 had another id.
    if (searchParams.get("eventid") !== "first_id") return response.writeHead(404).end();
    return response.setHeader("content-type", "application/json").end(JSON.stringify(usual()[0]));
  }
  return response.setHeader("content-type", "application/json").end(JSON.stringify({ features: answer() }));
}).listen(5210);
