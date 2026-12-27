import { expect, it } from "vitest";
import { fromBase64Url, toBase64Url } from "../src/base64.ts";
import { encrypt, signFor } from "../src/web-push.ts";
import { fakeEnv } from "./fakes.ts";

it("encrypts the example of RFC 8291", async () => {
  const publicKey = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
  const point = fromBase64Url(publicKey);
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: toBase64Url(point.slice(1, 33)),
    y: toBase64Url(point.slice(33)),
  };
  const curve = { name: "ECDH", namedCurve: "P-256" };
  const d = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
  const body = await encrypt(
    "When I grow up, I want to be a watermelon",
    "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
    "BTBZMqHH6r4Tts7J_aSIgg",
    {
      keys: {
        publicKey: await crypto.subtle.importKey("jwk", jwk, curve, true, []),
        privateKey: await crypto.subtle.importKey("jwk", { ...jwk, d }, curve, false, ["deriveBits"]),
      },
      salt: fromBase64Url("DGv6ra1nlYgDCS1FRnbzlw"),
    },
  );
  expect(toBase64Url(body)).toBe(
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
  );
});

it("signs for one service, for less than a day", async () => {
  const { VAPID_PUBLIC, VAPID_PRIVATE } = await fakeEnv();
  const vapid = { publicKey: VAPID_PUBLIC, privateKey: VAPID_PRIVATE, contact: "https://example.com" };
  const header = await signFor("https://web.push.apple.com/abc", vapid, 1000);
  const [, head, claims, signature] = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=/.exec(header)!;
  expect(JSON.parse(Buffer.from(claims!, "base64url").toString())).toEqual({
    aud: "https://web.push.apple.com",
    exp: 1000 + 12 * 3600,
    sub: "https://example.com",
  });
  const ecdsa = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("raw", fromBase64Url(VAPID_PUBLIC), ecdsa, false, ["verify"]);
  const text = new TextEncoder().encode(`${head}.${claims}`);
  expect(await crypto.subtle.verify(ecdsa, key, fromBase64Url(signature!), text)).toBe(true);
  // The same signature is used again, but not when it is nearly over.
  expect(await signFor("https://web.push.apple.com/other", vapid, 2000)).toBe(header);
  expect(await signFor("https://web.push.apple.com/other", vapid, 12 * 3600)).not.toBe(header);
});
