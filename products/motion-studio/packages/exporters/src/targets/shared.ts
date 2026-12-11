import type { Project } from "@motion-studio/core";
import { pageBodyCss } from "../css";
import { escapeHtml } from "../naming";
import type { FileLanguage } from "../types";
import type { ProjectFile, Target } from "./types";

/** Pieces several framework adapters build their files from. */

export const file = (
  path: string,
  language: FileLanguage,
  contents: string,
  note: string,
): ProjectFile => ({ path, language, contents, note });

export const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Indent a stylesheet's lines by two spaces, for a <style> block. */
export const indented = (css: string) =>
  css
    .trimEnd()
    .split("\n")
    .map((line) => (line ? `  ${line}` : line));

export function htmlPage(project: Project, head: string[], body: string[]): string {
  return [
    `<!doctype html>`,
    `<html lang="en">`,
    `  <head>`,
    `    <meta charset="utf-8" />`,
    `    <meta name="viewport" content="width=device-width, initial-scale=1" />`,
    `    <title>${escapeHtml(project.project.name)}</title>`,
    ...head.map((line) => `    ${line}`),
    `  </head>`,
    `  <body>`,
    ...body.map((line) => `    ${line}`),
    `  </body>`,
    `</html>`,
    ``,
  ].join("\n");
}

/** The page around the animation: it centres it in the window. Other pages don't need it. */
export function pageCss(project: Project): string {
  return [
    `*, *::before, *::after {`,
    `  box-sizing: border-box;`,
    `}`,
    ``,
    `body {`,
    ...pageBodyCss(project).map(([property, value]) => `  ${property}: ${value};`),
    `}`,
    ``,
  ].join("\n");
}

/** A framework's own Vite plugin, such as React's. */
export type VitePlugin = { name: string; import: string; call: string };

/** vite.config, when the framework or the styling needs a plugin; null when neither does. */
export function viteConfig(target: Target, frameworkPlugin: VitePlugin | null): ProjectFile | null {
  const styling = target.styling.plugin;
  if (!frameworkPlugin && !styling) return null;
  const plugins = [frameworkPlugin, styling].filter((plugin) => plugin !== null);
  return file(
    `vite.config.${target.options.language}`,
    target.options.language,
    [
      ...(styling ? [styling.import] : []),
      ...(frameworkPlugin ? [frameworkPlugin.import] : []),
      `import { defineConfig } from "vite";`,
      ``,
      `export default defineConfig({`,
      `  plugins: [${plugins.map((plugin) => plugin.call).join(", ")}],`,
      `});`,
      ``,
    ].join("\n"),
    `Vite, with ${plugins.map((plugin) => plugin.name).join(" and ")}.`,
  );
}

export function viteTsconfig(jsx: boolean, hasConfig: boolean): ProjectFile {
  return file(
    "tsconfig.json",
    "json",
    json({
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022", "DOM", "DOM.Iterable"],
        module: "ESNext",
        moduleResolution: "bundler",
        ...(jsx && { jsx: "react-jsx" }),
        strict: true,
        noEmit: true,
        isolatedModules: true,
        skipLibCheck: true,
        types: ["vite/client"],
      },
      include: ["src", ...(hasConfig ? ["vite.config.ts"] : [])],
    }),
    "TypeScript settings, strict.",
  );
}

/** Scripts for a Vite project: dev, build (type-checked first in TypeScript) and preview. */
export const viteScripts = (ts: boolean) => ({
  dev: "vite",
  build: ts ? "tsc --noEmit && vite build" : "vite build",
  preview: "vite preview",
});

/** File notes for an engine that plays from its own stylesheet (CSS keyframes, ADR 0023). */
export const ANIMATION_CSS_NOTE =
  "The animation, as CSS keyframes: the browser plays it, with no script for load timelines.";
export const TRIGGER_SCRIPT_NOTE =
  "The script that plays the hover, click, scroll and in-view timelines, whose CSS animations wait paused.";
