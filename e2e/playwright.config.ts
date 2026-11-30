import { defineConfig, devices } from "@playwright/test";

// >>> NOT RUN IN THE ENVIRONMENT THAT AUTHORED THESE TESTS (no browser available). Run them locally: see e2e/README.md. <<<
const WEB = process.env.E2E_WEB_URL ?? "http://localhost:3000";
export default defineConfig({
  testDir: "./tests", timeout: 30_000, retries: process.env.CI ? 1 : 0, workers: 1, // one worker: tests share one seeded database
  use: { baseURL: WEB, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /public\.spec\.ts/ }],
});
