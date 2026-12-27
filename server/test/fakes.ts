import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Env, Task } from "../src/env.ts";
import { toBase64Url } from "../src/base64.ts";

/** The part of a Cloudflare database that the server uses, on the SQLite of Node. */
function fakeDatabase(): D1Database {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(`${import.meta.dirname}/../schema.sql`, { encoding: "utf8" }));
  const prepare = (sql: string, values: SQLInputValue[] = []) => ({
    bind: (...next: SQLInputValue[]) => prepare(sql, next),
    first: async () => db.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...values) }),
    run: async () => db.prepare(sql).run(...values),
  });
  return {
    prepare,
    batch: async (all: { run: () => Promise<unknown> }[]) => {
      for (const each of all) await each.run();
    },
  } as unknown as D1Database;
}

export type FakeEnv = Env & { tasks: Task[]; delays: (number | undefined)[] };

export async function fakeEnv(more: Partial<Env> = {}): Promise<FakeEnv> {
  const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const tasks: Task[] = [];
  const delays: (number | undefined)[] = [];
  return {
    DB: fakeDatabase(),
    QUEUE: {
      send: async (task: Task, options?: { delaySeconds?: number }) => {
        tasks.push(structuredClone(task));
        delays.push(options?.delaySeconds);
      },
      sendBatch: async (all: Iterable<{ body: Task }>) => {
        for (const { body } of all) tasks.push(structuredClone(body));
      },
    } as unknown as Env["QUEUE"],
    SITE: "https://quakesbycountry.vercel.app",
    VAPID_PUBLIC: toBase64Url((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer),
    VAPID_PRIVATE: ((await crypto.subtle.exportKey("jwk", pair.privateKey)) as JsonWebKey).d!,
    tasks,
    delays,
    ...more,
  };
}

/** A browser that can read its own messages. */
export async function fakeBrowser(name: string) {
  const keys = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
    "deriveBits",
  ])) as CryptoKeyPair;
  return {
    kind: "web" as const,
    address: `https://fcm.googleapis.com/fcm/send/${name}`,
    p256dh: toBase64Url((await crypto.subtle.exportKey("raw", keys.publicKey)) as ArrayBuffer),
    auth: toBase64Url(crypto.getRandomValues(new Uint8Array(16))),
  };
}
