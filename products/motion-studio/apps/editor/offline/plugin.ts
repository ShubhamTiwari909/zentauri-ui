import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import type { Plugin, ResolvedConfig } from "vite";
import { BRAND } from "../../../packages/core/src/brand.ts";

/** The installed app's name, colours and icons (Polar Night ground, as the editor's chrome). */
const MANIFEST = {
  name: BRAND.name,
  short_name: BRAND.name,
  description: "Design motion once, preview it, and export clean code for your stack.",
  id: "./",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#0b1426",
  theme_color: "#0b1426",
  icons: [
    { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    {
      src: "icons/icon-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};

/** Every file under a folder, as slash-separated paths relative to it. */
const filesIn = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"));

/**
 * The offline app (ADR 0011), for production builds only: a web app manifest, linked from the
 * page, and a service worker that caches every file the build wrote. Its version is a hash of
 * those files, so any change to the build is a new version the editor offers to reload into.
 */
export function offlineApp(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "motion-studio:offline-app",
    apply: "build",
    configResolved(resolved) {
      config = resolved;
    },
    transformIndexHtml: () => [
      {
        tag: "link",
        attrs: { rel: "manifest", href: `${config.base}manifest.webmanifest` },
        injectTo: "head",
      },
    ],
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "manifest.webmanifest",
        source: `${JSON.stringify(MANIFEST, null, 2)}\n`,
      });
    },
    writeBundle: {
      order: "post",
      handler() {
        const outDir = resolve(config.root, config.build.outDir);
        const files = filesIn(outDir)
          .filter((file) => file !== "sw.js" && !file.endsWith(".map"))
          .sort();
        const hash = createHash("sha256");
        for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)));
        const template = readFileSync(join(config.root, "offline/service-worker.js"), "utf8");
        const source = template
          .replace('"__VERSION__"', JSON.stringify(hash.digest("hex").slice(0, 12)))
          .replace("[/* files */]", JSON.stringify(files));
        if (source.includes("__VERSION__") || source.includes("[/* files */]")) {
          throw new Error("offline/service-worker.js lost its build placeholders");
        }
        writeFileSync(join(outDir, "sw.js"), source);
      },
    },
  };
}
