import { defineConfig, devices } from "@playwright/test";

const exported = process.env.TEST_EXPORT === "1";
const baseURL = exported ? "http://127.0.0.1:3001" : "http://127.0.0.1:3000";
const authoring = /\/(admin|upload|write)\.spec\.ts$/;

export default defineConfig({
  ...(exported ? { testIgnore: authoring } : process.env.TEST_AUTHORING === "1" ? { testMatch: authoring } : {}),
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], browserName: "chromium" },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], browserName: "chromium" },
    },
  ],
  webServer: {
    // Node resolves the external modules emitted by the Next dev server in CI.
    command: exported ? "bun scripts/serve-test-export.mjs" : process.env.CI
      ? "bun run gallery:build && node scripts/local-authoring-server.mjs"
      : "bun run start",
    timeout: 120_000,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
