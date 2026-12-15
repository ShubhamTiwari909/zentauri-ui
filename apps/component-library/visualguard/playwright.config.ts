import { defineConfig } from "@playwright/test";
import type { DocsTheme } from "./routes";

const sizes = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
  narrow: { width: 320, height: 844 },
};
const resultsDir =
  process.env.VISUALGUARD_RESULTS_DIR ?? "../visualguard-results";

export default defineConfig({
  testDir: ".",
  testMatch: "typography.visual.spec.ts",
  globalSetup: "./global-setup.ts",
  outputDir: `${resultsDir}/tests`,
  timeout: 180000,
  expect: { timeout: 10000 },
  fullyParallel: true,
  // Concurrent full-page captures can produce unstable mobile screenshots.
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [
    ["dot"],
    ["html", { outputFolder: `${resultsDir}/report`, open: "never" }],
    ["json", { outputFile: `${resultsDir}/results.json` }],
    ["junit", { outputFile: `${resultsDir}/junit.xml` }],
  ],
  use: {
    baseURL: "http://127.0.0.1:3110",
    browserName: "chromium",
    locale: "en-US",
    timezoneId: "UTC",
    contextOptions: { reducedMotion: "reduce" },
    deviceScaleFactor: 1,
    trace: "retain-on-failure",
  },
  projects: (["light", "dark"] as DocsTheme[]).flatMap((theme) =>
    Object.entries(sizes).map(([size, viewport]) => ({
      name: `${theme}-${size}`,
      metadata: { theme, size },
      use: {
        viewport,
        colorScheme: theme,
        isMobile: size !== "desktop",
        hasTouch: size !== "desktop",
      },
    })),
  ),
  webServer: {
    command: "pnpm start --hostname 0.0.0.0 --port 3110",
    cwd: "..",
    url: "http://127.0.0.1:3110/preview/typography/editorial",
    reuseExistingServer: false,
    timeout: 60000,
  },
});
