import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { ownLangs } from "./src/words/langs.ts";

const countries = JSON.parse(readFileSync(new URL("./src/regions/world/index.json", import.meta.url), "utf8")) as {
  id: string;
}[];
/** The addresses that begin with a country, or another language. All others are Myanmar in English. */
const sites = [
  "en",
  ...ownLangs.map(({ site }) => site),
  ...countries.map(({ id }) => id).filter((id) => id !== "myanmar"),
].join("|");

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  // The preview image gives this path to sharp, so Next.js cannot see that it is needed.
  outputFileTracingIncludes: { "/*/earthquake/*/opengraph-image/*": ["./src/data/fonts/*.ttf"] },
  headers: async () => [
    {
      source: "/fonts/:file*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    },
  ],
  redirects: async () => [
    { source: "/en/:path*", destination: "/:path*", permanent: true },
    // Its code, for people who try it. Myanmar was here first and has the short addresses.
    { source: "/mm/:path*", destination: "/:path*", permanent: true },
  ],
  // English pages have no language in their address. Files such as /history.json are found before this.
  rewrites: async () => [
    { source: "/", destination: "/en" },
    { source: `/:path((?!(?:${sites})(?:/|$)).+)`, destination: "/en/:path" },
  ],
};

export default config;
