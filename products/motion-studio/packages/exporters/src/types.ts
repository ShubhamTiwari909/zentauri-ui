import type { LeftOut } from "@motion-studio/core";
import type { CompatibilityIssue } from "@motion-studio/engines";

export type Framework = "vanilla" | "react" | "astro" | "vue" | "svelte";
/** Plain CSS, Tailwind CSS v4 utilities, or CSS Modules (React and Vue). */
export type Styling = "css" | "tailwind" | "modules";
/** GSAP, Motion, the browser's own Web Animations API (ADR 0022), or CSS keyframes (ADR 0023). */
export type Engine = "gsap" | "motion" | "waapi" | "keyframes";
export type Language = "js" | "ts";

export type ExportOptions = {
  framework: Framework;
  styling: Styling;
  engine: Engine;
  language: Language;
  images?: "embedded" | "separate";
};

export type FileLanguage =
  "html" | "css" | "js" | "jsx" | "ts" | "tsx" | "astro" | "vue" | "svelte" | "json" | "markdown";

export type ExportFile = {
  /** Path inside the export folder, e.g. "index.html" or "src/HeroEntrance.tsx". */
  path: string;
  language: FileLanguage;
  contents: string;
};

export type ExportImageAsset = {
  path: string;
  mimeType: string;
  bytes: Uint8Array<ArrayBuffer>;
};

export type ExportImageAssets = {
  files: ExportImageAsset[];
  /** Image layers whose original sources are retained in the generated code. */
  kept: string[];
};

export type ExportBundle = {
  /** Folder name, e.g. "hero-entrance-react-tailwind-gsap-ts". */
  name: string;
  options: ExportOptions;
  /** Every file of a project that runs as it is: the animation first, then the rest. */
  files: ExportFile[];
  imageAssets?: ExportImageAssets;
  /** Path of the file that holds the animation, shown first in the code preview. */
  main: string;
  /** Features the engine can't express exactly. Empty means the export matches the preview. */
  issues: CompatibilityIssue[];
  /** Runtime packages to add to an existing project, exact versions, e.g. ["gsap@3.15.1"]. */
  install: string[];
  /** Does it run as it is, with nothing to install or build (Vanilla, plain CSS, JavaScript)? */
  buildFree: boolean;
  /** Hidden layers, and timelines they trigger, that the export leaves out (schema v7). */
  leftOut: LeftOut;
};

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  framework: "vanilla",
  styling: "css",
  engine: "gsap",
  language: "js",
};

/** "vanilla-css-gsap-js": a target's id, used in folder and snapshot names. */
export const targetId = (options: ExportOptions) => {
  const { framework, styling, engine, language } = options;
  return `${framework}-${styling}-${engine}-${language}`;
};
