import { defineConfig } from "tsdown";

// The server runs with plain Node (`node dist/cli.js`), so the workspace packages, which are
// TypeScript source inside the repository, are bundled in, and with them Prettier, which the
// exporters load on first export. The MCP SDK and Zod are this package's own dependencies.
export default defineConfig({
  entry: { cli: "src/cli.ts", index: "src/index.ts" },
  format: "esm",
  platform: "node",
  target: "node20.19",
  deps: { alwaysBundle: [/^@motion-studio\//], onlyBundle: false },
  dts: false,
  fixedExtension: false,
  clean: true,
});
