import { fromBase64Url, toBase64Url, unsignedJwt } from "./base64.ts";

const text = (value: string) => new TextEncoder().encode(value);
const CURVE = { name: "ECDH", namedCurve: "P-256" } as const;
const RECORD_SIZE = 4096;

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

/** HKDF: extracts a key from `secret` and expands it to `length` bytes. */
async function derive(secret: BufferSource, salt: BufferSource, info: BufferSource, length: number) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, 8 * length));
}

type Own = { keys: CryptoKeyPair; salt: Uint8Array<ArrayBuffer> };
const fresh = async (): Promise<Own> => ({
  keys: (await crypto.subtle.generateKey(CURVE, true, ["deriveBits"])) as CryptoKeyPair,
  salt: crypto.getRandomValues(new Uint8Array(16)),
});

/** RFC 8291. Only the browser can read the message, not the service that carries it. A test uses the example there. */
export async function encrypt(message: string, p256dh: string, auth: string, own?: Own) {
  const { keys, salt } = own ?? (await fresh());
  const theirs = fromBase64Url(p256dh);
  const ours = new Uint8Array((await crypto.subtle.exportKey("raw", keys.publicKey)) as ArrayBuffer);
  const theirKey = await crypto.subtle.importKey("raw", theirs, CURVE, false, []);
  // The types of Cloudflare give this name a dollar sign, but it runs without.
  const agreement = { name: "ECDH", public: theirKey } as unknown as SubtleCryptoDeriveKeyAlgorithm;
  const shared = await crypto.subtle.deriveBits(agreement, keys.privateKey, 256);

  const secret = await derive(shared, fromBase64Url(auth), join(text("WebPush: info\0"), theirs, ours), 32);
  const key = await derive(secret, salt, text("Content-Encoding: aes128gcm\0"), 16);
  const iv = await derive(secret, salt, text("Content-Encoding: nonce\0"), 12);

  const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
  // 2 marks the end of the last record.
  const sealed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, join(text(message), Uint8Array.of(2)));
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, RECORD_SIZE);
  return join(salt, size, Uint8Array.of(ours.length), ours, new Uint8Array(sealed));
}

/** Signing costs computing time, and one signature is good for every address at the same service. */
const signed = new Map<string, { header: string; until: number }>();
const SIGNED_FOR = 12 * 3600;

export type Vapid = { publicKey: string; privateKey: string; contact: string };

/** RFC 8292. It proves to the push service that the message comes from us. */
export async function signFor(endpoint: string, { publicKey, privateKey, contact }: Vapid, now: number) {
  const audience = new URL(endpoint).origin;
  const known = signed.get(audience + publicKey);
  if (known && known.until > now + 3600) return known.header;

  const point = fromBase64Url(publicKey);
  const key = await crypto.subtle.importKey(
    "jwk",
    {
      kty: "EC",
      crv: "P-256",
      x: toBase64Url(point.slice(1, 33)),
      y: toBase64Url(point.slice(33)),
      d: privateKey,
    },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const until = now + SIGNED_FOR;
  const unsigned = unsignedJwt({ typ: "JWT", alg: "ES256" }, { aud: audience, exp: until, sub: contact });
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text(unsigned));
  const header = `vapid t=${unsigned}.${toBase64Url(signature)}, k=${publicKey}`;
  signed.set(audience + publicKey, { header, until });
  return header;
}
