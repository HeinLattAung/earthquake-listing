import type { Env } from "./env.ts";
import { isRemoved, sendToAndroid } from "./firebase.ts";
import type { Message } from "./message.ts";
import type { Subscriber } from "../../src/data/alerts.ts";
import { encrypt, signFor } from "./web-push.ts";

/** An old message about an earthquake helps nobody. */
const KEEP_FOR = 2 * 3600;
const PATIENCE = 10_000;

/** "gone": the address will never work again. "later": try once more. */
export type Outcome = "sent" | "gone" | "later";

export async function deliver(env: Env, to: Subscriber, message: Message): Promise<Outcome> {
  const now = Math.floor(Date.now() / 1000);
  try {
    if (to.kind === "android") {
      if (!env.FIREBASE) return "later";
      const response = await sendToAndroid(env.FIREBASE, to.address, message, now);
      if (response.ok) return "sent";
      return (await isRemoved(response)) ? "gone" : report(to.kind, response.status);
    }
    const response = await fetch(to.address, {
      method: "POST",
      headers: {
        Authorization: await signFor(
          to.address,
          { publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE, contact: env.SITE },
          now,
        ),
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(KEEP_FOR),
        Urgency: "high",
      },
      body: await encrypt(JSON.stringify(message), to.p256dh, to.auth),
      // It goes to the push service, never on to where that points.
      redirect: "manual",
      signal: AbortSignal.timeout(PATIENCE),
    });
    if (response.ok) return "sent";
    // Not 400 or 403: those can also be a mistake of ours, and then everybody would be deleted.
    return [404, 410].includes(response.status) ? "gone" : report(to.kind, response.status);
  } catch (error) {
    console.error("Not delivered:", error instanceof Error ? error.message : error);
    return "later";
  }
}

/** Never the address: the log is not the place for it. */
function report(kind: string, status: number): Outcome {
  console.error(`Not delivered: ${kind} answered ${status}`);
  return "later";
}
