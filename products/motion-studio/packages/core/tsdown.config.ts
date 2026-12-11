import { defineConfig } from "tsdown";

// One ESM file and one bundled declaration file, for publishing (ADR 0018). Inside the
// workspace, the editor, tests and docs import src/ directly, so nothing needs building first.
export default defineConfig({
  entry: "src/index.ts",
  format: "esm",
  platform: "neutral",
  target: "es2022",
  // Type-check every source file, in a fixed order, before writing declarations, so they come
  // out the same on every build. Otherwise types are created as files are emitted, in whatever
  // order the bundler asks, which changes the order of some types' members (the API reports).
  // It also fails the build on a type error.
  dts: { typecheck: true, tsc: { eager: true } },
  sourcemap: true,
  clean: true,
});
