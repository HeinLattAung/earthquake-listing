import { ALERT_MAGNITUDES, ALERT_RADII } from "../../src/core/alerts.ts";
import type { Subscriber } from "../../src/data/alerts.ts";
import type { RawQuake } from "../../src/data/usgs.ts";
import { langsOf } from "../../src/words/langs.ts";
import { countriesAt, regionOf } from "./countries.ts";
import type { Env } from "./env.ts";

/** The free queue moves about 3,300 groups of 8 a day. So 5,000 people can hear about 5 earthquakes a day, 500 about 50. */
const MOST = 5_000;
/** The push services of the browsers. Without this list, anyone could make our server call any address. */
const SERVICES =
  /^https:\/\/(fcm\.googleapis\.com|([\w-]+\.)+(push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com))\//;

const isText = (value: unknown, most: number): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= most;
const isKey = (value: unknown, length: number): value is string =>
  isText(value, 100) && /^[\w-]+={0,2}$/.test(value) && Buffer.from(value, "base64url").length === length;

const isWithin = (value: unknown, most: number): value is number =>
  typeof value === "number" && Math.abs(value) <= most;

/** Null when anything is not what our own pages send. */
export function readSubscriber(body: unknown): Subscriber | null {
  if (typeof body !== "object" || body === null) return null;
  const { kind, address, p256dh, auth, town, latitude, longitude, ...choice } = body as Record<string, unknown>;
  const region = regionOf(choice.region)?.id;
  const radius = ALERT_RADII.find((each) => each === choice.radius);
  const magnitude = ALERT_MAGNITUDES.find((each) => each === choice.magnitude);
  const lang = region && langsOf(region).find((each) => each === choice.lang);
  if (!region || radius === undefined || !magnitude || !lang || !isText(address, 1024)) return null;
  // Only the one who sends the name of the town ever reads it.
  if (!isText(town, 100) || !isWithin(latitude, 90) || !isWithin(longitude, 360)) return null;
  const rest = { address, region, town, latitude, longitude, radius, magnitude, lang };
  if (kind === "android") return /^[\w:-]+$/.test(address) ? { kind, ...rest } : null;
  if (kind !== "web" || !SERVICES.test(address) || !isKey(p256dh, 65) || !isKey(auth, 16)) return null;
  return { kind, p256dh, auth, ...rest };
}

export async function save({ DB }: Env, to: Subscriber): Promise<"new" | "changed" | "full"> {
  const known = await DB.prepare("SELECT 1 FROM subscribers WHERE address = ?").bind(to.address).first();
  if (!known) {
    const last = await DB.prepare("SELECT COUNT(*) AS n FROM subscribers").first<{ n: number }>();
    if (last!.n >= MOST) return "full";
  }
  const keys = to.kind === "web" ? [to.p256dh, to.auth] : [null, null];
  await DB.prepare(
    `INSERT INTO subscribers (address, kind, p256dh, auth, region, town, latitude, longitude, radius, magnitude, lang)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (address) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, region = excluded.region,
       town = excluded.town, latitude = excluded.latitude, longitude = excluded.longitude,
       radius = excluded.radius, magnitude = excluded.magnitude, lang = excluded.lang`,
  )
    .bind(to.address, to.kind, ...keys, to.region, to.town, to.latitude, to.longitude, to.radius, to.magnitude, to.lang)
    .run();
  return known ? "changed" : "new";
}

export const remove = ({ DB }: Env, addresses: readonly string[]) =>
  DB.prepare("DELETE FROM subscribers WHERE address IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(addresses))
    .run();

type Row = Subscriber & { number: number };
type Lane = { lane: number; lanes: number; after: number; count: number };

/**
 * Who wants to hear about an earthquake that they knew with the magnitude `before`, or 0. The distance is that of
 * src/core/geo.ts. The latitude comes first, because it is quick to compare.
 */
const WANTS = `magnitude > ?1 AND magnitude <= ?2 AND (
  (radius = 0 AND region IN (SELECT value FROM json_each(?5)))
  OR (abs(latitude - ?3) * 111 <= radius AND 12742 * asin(min(1, sqrt(
    pow(sin(radians(latitude - ?3) / 2), 2) +
    cos(radians(?3)) * cos(radians(latitude)) * pow(sin(radians(longitude - ?4) / 2), 2)
  ))) <= radius))`;
const valuesFor = (quake: RawQuake, before: number) => [
  before,
  quake.magnitude,
  quake.latitude,
  quake.longitude,
  JSON.stringify(countriesAt(quake)),
];

export async function countFor({ DB }: Env, quake: RawQuake, before: number): Promise<number> {
  const row = await DB.prepare(`SELECT COUNT(*) AS n FROM subscribers WHERE ${WANTS}`)
    .bind(...valuesFor(quake, before))
    .first<{ n: number }>();
  return row!.n;
}

/** The next people of a lane. */
export async function nextFor({ DB }: Env, quake: RawQuake, before: number, { lane, lanes, after, count }: Lane) {
  const { results } = await DB.prepare(
    `SELECT * FROM subscribers WHERE number > ?6 AND number % ?7 = ?8 AND ${WANTS} ORDER BY number LIMIT ?9`,
  )
    .bind(...valuesFor(quake, before), after, lanes, lane, count)
    .all<Row>();
  return results;
}

export async function those({ DB }: Env, addresses: readonly string[]) {
  const { results } = await DB.prepare("SELECT * FROM subscribers WHERE address IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(addresses))
    .all<Row>();
  return results;
}
