import type { RegionId } from "../../core/region.ts";
import { askStatus, isOutdated, langFor, tellServer, unsubscribe, type Wanted } from "../../data/alerts.ts";
import type { Lang } from "../../words/langs.ts";
import { dropAddress, findAddress } from "./browser.ts";
import { readSaved, save } from "./saved.ts";

export async function turnOn(wanted: Wanted) {
  const { publicKey } = await askStatus();
  save(await tellServer(await findAddress(publicKey), wanted));
}

/** Works without a connection too: a message to an address that ended makes the server delete it. */
export async function turnOff() {
  const address = await dropAddress();
  save(null);
  if (address) await unsubscribe(address).catch(() => {});
}

export async function keepUp(here: { region: RegionId; lang: Lang }) {
  const saved = readSaved();
  if (!saved || Notification.permission !== "granted") return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  const lang = langFor(saved, here);
  if (saved.lang !== lang || isOutdated(saved, subscription?.endpoint)) await turnOn({ ...saved, lang });
}
