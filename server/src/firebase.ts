import { toBase64Url, unsignedJwt } from "./base64.ts";

type Account = { project_id: string; client_email: string; private_key: string };
let pass: { token: string; until: number; owner: string } | null = null;

/** Google gives a pass for one hour in exchange for a signed note. */
async function passFor({ client_email, private_key }: Account, now: number): Promise<string> {
  if (pass && pass.owner === client_email && pass.until > now + 300) return pass.token;
  const der = Buffer.from(private_key.replace(/-----[^-]+-----|\s/g, ""), "base64");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(der),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const unsigned = unsignedJwt(
    { alg: "RS256", typ: "JWT" },
    {
      iss: client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    },
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${toBase64Url(signature)}`,
    }),
  });
  if (!response.ok) throw new Error(`Google gave no pass: ${response.status}`);
  const { access_token, expires_in } = (await response.json()) as { access_token: string; expires_in: number };
  pass = { token: access_token, until: now + expires_in, owner: client_email };
  return access_token;
}

/** Android shows a message without `notification` through the app's own code, which also reads `body` after a tap. */
export async function sendToAndroid(
  file: string,
  address: string,
  { title, body, tag, path }: { title: string; body: string; tag: string; path: string },
  now: number,
): Promise<Response> {
  const account = JSON.parse(file) as Account;
  const token = await passFor(account, now);
  return fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token: address,
        data: { title, message: body, tag, channelId: "earthquakes", body: JSON.stringify({ path }) },
        android: { priority: "HIGH", ttl: `${2 * 3600}s` },
      },
    }),
  });
}

/** The app was removed from the phone, or this was never an address. Other errors can be a mistake of ours. */
export async function isRemoved(response: Response): Promise<boolean> {
  if (response.status !== 400) return response.status === 404;
  return /not a valid FCM registration token/i.test(await response.text());
}
