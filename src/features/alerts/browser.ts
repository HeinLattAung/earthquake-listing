import type { Address } from "../../data/alerts.ts";

export type Support = "yes" | "refused" | "iphone" | "no";

/** An iPhone hides everything about notifications until the site is on the home screen. */
export function readSupport(): Support {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) {
    return Notification.permission === "denied" ? "refused" : "yes";
  }
  // An iPad says that it is a Mac, but no Mac has a touch screen.
  const isApple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isAdded = matchMedia("(display-mode: standalone)").matches;
  return isApple && !isAdded ? "iphone" : "no";
}

const toBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");

/** The address of this browser. Makes one when there is none, or when it was made for another key. */
export async function findAddress(publicKey: string): Promise<Address> {
  await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
  const { pushManager } = await navigator.serviceWorker.ready;
  let subscription = await pushManager.getSubscription();
  const madeFor = subscription?.options.applicationServerKey;
  if (subscription && madeFor && toBase64Url(madeFor) !== publicKey) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  return {
    kind: "web",
    address: subscription.endpoint,
    p256dh: toBase64Url(subscription.getKey("p256dh")!),
    auth: toBase64Url(subscription.getKey("auth")!),
  };
}

/** Ends it in the browser, and gives the address that stopped working. */
export async function dropAddress(): Promise<string | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  await subscription?.unsubscribe();
  return subscription?.endpoint ?? null;
}
