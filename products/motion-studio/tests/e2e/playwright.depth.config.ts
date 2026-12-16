import { defineConfig } from "@playwright/test";
// Offline export probes only. The standard Chromium config also drives the editor.
export default defineConfig({
  testDir: "./specs",
  testMatch: "depth-camera.spec.ts",
  grepInvert: /author depth|Try tilt/,
  projects: (["chromium", "firefox", "webkit"] as const).map((browserName) => ({
    name: browserName,
    use: { browserName, ...(browserName === "chromium" && { channel: "chromium" }) },
  })),
});
