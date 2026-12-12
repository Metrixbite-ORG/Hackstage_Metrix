import { defineConfig, devices } from "@playwright/test";

/**
 * E2E smoke tests. Expects a running app with a seeded database:
 *   pnpm db:seed && pnpm dev   (or the Docker stack)
 *   E2E_BASE_URL=http://localhost:3000 pnpm test:e2e
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  // Specs share one seeded database (counts, bookings), so they run serially.
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "ro-RO",
    timezoneId: "Europe/Bucharest",
    trace: "retain-on-failure",
  },
  // PLAYWRIGHT_CHANNEL=msedge (or chrome) reuses an installed browser instead of the bundled Chromium.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL || undefined } }],
});
