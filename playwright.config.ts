import { defineConfig, devices } from "@playwright/test";

// Browser tests written in QA live next to their feature's specs:
//   sdd/spec/<feature>/playwright/*.spec.ts
// They run against BASE_URL (the deployed reference build in the workshop), or a local dev server.
export default defineConfig({
  testDir: "sdd/spec",
  testMatch: "**/playwright/**/*.spec.ts",
  timeout: 30_000,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
