import { expect, it } from "vitest";
import { startOf } from "./first-page.ts";
import countries from "./world/index.json" with { type: "json" };

const open = (country: string | null, chosen?: string, more: Record<string, string> = {}) =>
  startOf({
    headers: new Headers({
      "sec-fetch-dest": "document",
      "sec-fetch-site": "none",
      ...(country && { "x-vercel-ip-country": country }),
      ...more,
    }),
    cookies: { get: () => (chosen === undefined ? undefined : { value: chosen }) },
  });

it.each([
  ["JP", "/jp"],
  ["TH", "/th"],
  ["MY", "/malaysia"],
  ["MM", null],
  // Antarctica has no page, "T1" is what some services say for Tor, and EN and MYANMAR are no codes.
  ["AQ", null],
  ["T1", null],
  ["EN", null],
  ["", null],
  [null, null],
])("opens the country of the address: %s", (country, path) => expect(open(country)).toBe(path));

it("knows the code of every country in the list", () => {
  for (const { id, also } of countries) {
    if (id === "myanmar") continue;
    const code = id === "malaysia" ? "MY" : id.toUpperCase();
    expect(open(code)).toBe(`/${id}`);
    expect(also).toContain(code);
  }
});

it.each([
  ["jp", "/jp"],
  ["en", null],
  ["my", "/my"],
])("prefers what was chosen before: %s", (chosen, path) => expect(open("TH", chosen)).toBe(path));

it("does not trust the cookie", () => {
  for (const chosen of ["//evil.example", "../x", "", "zz"]) expect(open("TH", chosen)).toBe("/th");
});

it("stays when a link in Myanmar's pages leads to the first page", () =>
  expect(open("TH", undefined, { "sec-fetch-site": "same-origin" })).toBeNull());

it("shows search engines and chat apps always the same", () => {
  expect(open("US", undefined, { "sec-fetch-dest": "" })).toBeNull();
  expect(open("US", undefined, { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" })).toBeNull();
});

it.each([
  ["TH", "th-TH,th;q=0.9,en;q=0.8", "/thai"],
  ["TH", "th", "/thai"],
  ["TH", "en-US,en;q=0.9,th;q=0.8", "/th"],
  ["TH", "de-DE,de;q=0.9", "/th"],
  ["TH", "de-DE,th;q=0.9", "/thai"],
  ["MM", "my-MM,my;q=0.9,en;q=0.8", "/my"],
  ["MM", "en-US,en;q=0.9", null],
  // Thai is only written for Thailand, and "ms-MY" is Malay.
  ["JP", "th-TH,th;q=0.9", "/jp"],
  ["MY", "ms-MY,ms;q=0.9", "/malaysia"],
])("opens %s for a browser that prefers %s", (country, language, path) =>
  expect(open(country, undefined, { "accept-language": language })).toBe(path),
);

it("prefers a chosen language to that of the browser", () => {
  expect(open("TH", "th", { "accept-language": "th" })).toBe("/th");
  expect(open("US", "thai", { "accept-language": "en" })).toBe("/thai");
});
