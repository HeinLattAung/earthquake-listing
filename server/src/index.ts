import { idOfCode } from "../../src/core/region.ts";
import type { AlertsStatus, CountryAnswer } from "../../src/data/alerts.ts";
import { regionOf } from "./countries.ts";
import { deliver } from "./deliver.ts";
import type { Env, Task } from "./env.ts";
import { welcome } from "./message.ts";
import { readSubscriber, remove, save } from "./subscribers.ts";
import { lookAtUsgs, tell } from "./watch.ts";

const MOST_BYTES = 4096;

/** Only our own pages. The app is not a page and sends no origin. */
function allow(origin: string | null, site: string): Record<string, string> {
  const isOurs = origin === site || /^http:\/\/localhost:\d+$/.test(origin ?? "");
  return isOurs
    ? {
        "Access-Control-Allow-Origin": origin!,
        "Access-Control-Allow-Methods": "GET, PUT, DELETE",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        Vary: "Origin",
      }
    : {};
}

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MOST_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function answer(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const { method } = request;
  if (pathname === "/status" && method === "GET") {
    const row = await env.DB.prepare("SELECT value FROM state WHERE name = 'checkedAt'").first<{ value: number }>();
    return Response.json({ checkedAt: row?.value ?? 0, publicKey: env.VAPID_PUBLIC } satisfies AlertsStatus);
  }
  // For the app, which has no page of ours to tell it. It is not stored.
  if (pathname === "/country" && method === "GET") {
    const id = idOfCode(request.headers.get("CF-IPCountry") ?? "");
    return Response.json({ country: regionOf(id)?.id ?? null } satisfies CountryAnswer);
  }
  if (pathname !== "/subscription" || (method !== "PUT" && method !== "DELETE")) return empty(404);

  // The number is only counted for a minute, and not stored.
  const caller = request.headers.get("CF-Connecting-IP") ?? "";
  if (env.LIMIT && !(await env.LIMIT.limit({ key: caller })).success) return empty(429);

  const body = await readBody(request);
  if (method === "DELETE") {
    const address = (body as { address?: unknown } | null)?.address;
    if (typeof address !== "string") return empty(400);
    // Nobody can guess an address, so knowing it is enough.
    await remove(env, [address]);
    return empty(204);
  }
  const subscriber = readSubscriber(body);
  if (!subscriber) return empty(400);
  const result = await save(env, subscriber);
  if (result === "full") return empty(507);
  if (result === "new" && (await deliver(env, subscriber, welcome(subscriber))) !== "sent") {
    // Better to say so now than to stay silent at the next earthquake.
    await remove(env, [subscriber.address]);
    return empty(502);
  }
  return empty(204);
}
const empty = (status: number) => new Response(null, { status });

export default {
  async fetch(request, env) {
    const headers = allow(request.headers.get("Origin"), env.SITE);
    const response =
      request.method === "OPTIONS"
        ? empty(204)
        : await answer(request, env).catch((error: unknown) => {
            console.error(error);
            return empty(500);
          });
    for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    return response;
  },
  scheduled: (_, env) => lookAtUsgs(env, Math.floor(Date.now() / 1000)),
  async queue(batch, env) {
    for (const { body } of batch.messages) await tell(env, body);
  },
} satisfies ExportedHandler<Env, Task>;
