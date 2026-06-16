import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 1,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3001",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], locale: "ar-EG" },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], locale: "ar-EG" },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3001/api/health",
    reuseExistingServer: true,
    timeout: 30000,
  },
  globalSetup: "./e2e/global-setup.ts",
});
