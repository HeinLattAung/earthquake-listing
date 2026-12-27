import type { AlertChoice } from "../core/alerts.ts";
import type { Point } from "../core/earthquake.ts";
import type { RegionId } from "../core/region.ts";
import type { Lang } from "../words/langs.ts";

/** The server in server/. Both names are needed: the website and the app each see only their own. */
export const ALERTS_URL =
  process.env.NEXT_PUBLIC_ALERTS_URL ??
  process.env.EXPO_PUBLIC_ALERTS_URL ??
  "https://myanmarquakes.heinlattaung-dev.workers.dev";

/** Where a message goes: the address a browser or Google gave to this device. */
export type Address =
  { kind: "web"; address: string; p256dh: string; auth: string } | { kind: "android"; address: string };
/** The place is that of the town, so the server needs no list of all towns of the world. */
export type Wanted = AlertChoice & Point & { region: RegionId; lang: Lang };
export type Subscriber = Address & Wanted;

export type AlertsStatus = {
  /** When the server last read USGS, in seconds. */
  checkedAt: number;
  /** Browsers only accept messages signed with this key. */
  publicKey: string;
};
/** USGS is read every minute. After this long something is wrong. */
export const LATE_AFTER = 15 * 60;

async function send(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(ALERTS_URL + path, { ...init, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`The notification server answered ${response.status}`);
  return response;
}
const asJson = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/** The country of the IP address, as our addresses name it. */
export type CountryAnswer = { country: RegionId | null };
export const askCountry = async (): Promise<RegionId | null> =>
  ((await (await send("/country", {})).json()) as CountryAnswer).country;

export const askStatus = async (): Promise<AlertsStatus> => (await send("/status", {})).json();
/** The server sends a first notification to a new address. It answers with an error when that fails. */
const subscribe = async (subscriber: Subscriber): Promise<void> =>
  void (await send("/subscription", asJson("PUT", subscriber)));
export const unsubscribe = async (address: string): Promise<void> =>
  void (await send("/subscription", asJson("DELETE", { address })));

/** What this device told the server the last time. */
export type SavedAlerts = Wanted & { address: string; at: number };
const nowInSeconds = () => Math.floor(Date.now() / 1000);
/** The server forgets addresses that stop working, so the device says hello now and then. */
const HELLO_AFTER = 3 * 86_400;

/** Devices change the address sometimes. */
export const isOutdated = (saved: SavedAlerts, address: string | undefined) =>
  saved.address !== address || nowInSeconds() - saved.at > HELLO_AFTER;

/** Tells the server, and gives what the device should remember. */
export async function tellServer(address: Address, wanted: Wanted) {
  const { region, town, latitude, longitude, radius, magnitude, lang } = wanted;
  const choice = { region, town, latitude, longitude, radius, magnitude, lang };
  await subscribe({ ...address, ...choice });
  return { ...choice, address: address.address, at: nowInSeconds() } satisfies SavedAlerts;
}

/** The language follows the site, but only where the notifications are from: a look at another country changes nothing. */
export const langFor = (saved: SavedAlerts, here: { region: RegionId; lang: Lang }): Lang =>
  saved.region === here.region ? here.lang : saved.lang;
