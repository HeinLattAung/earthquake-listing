import { defineConfig, devices } from "@playwright/test";

/** The same build with three different answers from USGS. */
const SITES = { quiet: 5211, strong: 5212, down: 5213 };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { channel: "chrome" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    { command: "node e2e/fake-usgs.ts", port: 5210 },
    ...Object.entries(SITES).map(([name, port]) => ({
      command: `npx next start --port ${port}`,
      port,
      env: { USGS_URL: `http://localhost:5210/${name}` },
    })),
  ],
});
