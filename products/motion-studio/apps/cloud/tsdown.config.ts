import { defineConfig } from "tsdown";
export default defineConfig({
  entry: ["src/main.ts"],
  platform: "node",
  target: "node22",
  format: "esm",
  deps: { alwaysBundle: [/^@motion-studio\//], onlyBundle: false },
  dts: false,
  fixedExtension: false,
});
