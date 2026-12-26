import type { NextConfig } from "next";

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
  redirects: async () => [{ source: "/en/:path*", destination: "/:path*", permanent: true }],
  // English pages have no language in their address. Files such as /history.json are found before this.
  rewrites: async () => [
    { source: "/", destination: "/en" },
    { source: "/:path((?!en(?:/|$)|my(?:/|$)).+)", destination: "/en/:path" },
  ],
};

export default config;
