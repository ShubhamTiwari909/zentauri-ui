import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4322";

export default defineConfig({
  testDir: "./docs",
  use: { ...devices["Desktop Chrome"], channel: "chromium", baseURL: url },
  webServer: {
    command:
      "pnpm --filter @motion-studio/docs build && pnpm --filter @motion-studio/docs preview --port 4322 --ignore-lock",
    url,
    timeout: 120_000,
  },
});
