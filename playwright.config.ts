import { defineConfig, devices } from "@playwright/test";

/** The same build with three different answers from USGS and the services of countries. */
const SITES = { quiet: 5211, strong: 5212, down: 5213 };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { channel: "chrome" },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } },
    },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    { command: "node e2e/fake-usgs.ts", port: 5210 },
    ...Object.entries(SITES).map(([name, port]) => ({
      command: `npx next start --port ${port}`,
      port,
      env: {
        USGS_URL: `http://localhost:5210/${name}`,
        TMD_FEED_URL: `http://localhost:5210/${name === "quiet" ? "tmd-feed" : "down"}`,
        // TMD only answers on the quiet day.
        TMD_API_URL: `http://localhost:5210/${name === "quiet" ? "tmd-year" : "down"}`,
        // The other services answer on every day but the last.
        JMA_URL: `http://localhost:5210/${name === "down" ? "down" : "jma"}`,
        GEONET_URL: `http://localhost:5210/${name === "down" ? "down" : "geonet"}`,
        BMKG_URLS: `http://localhost:5210/${name === "quiet" ? "bmkg" : "down"}`,
        TMD_UID: "someone",
        TMD_KEY: "secret",
      },
    })),
  ],
});
