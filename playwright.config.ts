import { defineConfig, devices } from "@playwright/test";

// Browser tests. `npm run test:e2e` starts an in-memory Postgres + `next dev` (e2e/test-server.mjs),
// so nothing touches the Railway database. Tests share one database, so they run one at a time.
// Set BASE_URL to run against an already-running app instead (e.g. the Railway deploy): then only the
// read-only smoke.spec.ts runs; the specs that write data skip themselves.
const baseURL = process.env.BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "node e2e/test-server.mjs",
        url: baseURL,
        timeout: 180_000,
        reuseExistingServer: false,
        stdout: "pipe",
      },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
