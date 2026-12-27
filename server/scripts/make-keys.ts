// Prints a new key pair for browsers, in the form of .dev.vars. Changing the keys later makes every browser subscribe again.
import { toBase64Url } from "../src/base64.ts";

const { publicKey, privateKey } = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
  "sign",
])) as CryptoKeyPair;
console.log(`VAPID_PUBLIC=${toBase64Url((await crypto.subtle.exportKey("raw", publicKey)) as ArrayBuffer)}`);
console.log(`VAPID_PRIVATE=${((await crypto.subtle.exportKey("jwk", privateKey)) as JsonWebKey).d}`);
