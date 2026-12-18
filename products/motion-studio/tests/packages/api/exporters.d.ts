import { LeftOut, Project } from "@motion-studio/core";
import { CompatibilityIssue } from "@motion-studio/engines";
type Framework = "vanilla" | "react" | "astro" | "vue" | "svelte";
/** Plain CSS, Tailwind CSS v4 utilities, or CSS Modules (React and Vue). */
type Styling = "css" | "tailwind" | "modules";
/** GSAP, Motion, the browser's own Web Animations API (ADR 0022), or CSS keyframes (ADR 0023). */
type Engine = "gsap" | "motion" | "waapi" | "keyframes";
type Language = "js" | "ts";
type ExportOptions = {
  framework: Framework;
  styling: Styling;
  engine: Engine;
  language: Language;
  images?: "embedded" | "separate";
};
type FileLanguage = "html" | "css" | "js" | "jsx" | "ts" | "tsx" | "astro" | "vue" | "svelte" | "json" | "markdown";
type ExportFile = {
  /** Path inside the export folder, e.g. "index.html" or "src/HeroEntrance.tsx". */
  path: string;
  language: FileLanguage;
  contents: string;
};
type ExportImageAsset = {
  path: string;
  mimeType: string;
  bytes: Uint8Array<ArrayBuffer>;
};
type ExportImageAssets = {
  files: ExportImageAsset[];
  /** Image layers whose original sources are retained in the generated code. */
  kept: string[];
};
type ExportBundle = {
  /** Folder name, e.g. "hero-entrance-react-tailwind-gsap-ts". */
  name: string;
  options: ExportOptions;
  /** Every file of a project that runs as it is: the animation first, then the rest. */
  files: ExportFile[];
  imageAssets?: ExportImageAssets;
  /** Path of the file that holds the animation, shown first in the code preview. */
  main: string;
  /** Known engine limitations. An empty list is not a browser parity measurement. */
  issues: CompatibilityIssue[];
  /** Runtime packages to add to an existing project, exact versions, e.g. ["gsap@3.15.1"]. */
  install: string[];
  /** Does it run as it is, with nothing to install or build (Vanilla, plain CSS, JavaScript)? */
  buildFree: boolean;
  /** Hidden layers, and timelines they trigger, that the export leaves out (schema v7). */
  leftOut: LeftOut;
};
export declare const DEFAULT_EXPORT_OPTIONS: ExportOptions;
/** "vanilla-css-gsap-js": a target's id, used in folder and snapshot names. */
export declare const targetId: (options: ExportOptions) => string;
/**
 * Package versions written into exported package.json files. Engines are pinned exactly: parity
 * is tested against these builds. Tooling takes the current minor and later patches. CI installs
 * these same versions and builds every export target with them.
 */
export declare const VERSIONS: {
  readonly gsap: string;
  readonly "@gsap/react": "2.1.2";
  readonly motion: string;
  readonly react: "^19.3.1";
  readonly "react-dom": "^19.3.1";
  readonly "@types/react": "^19.3.3";
  readonly "@types/react-dom": "^19.3.0";
  readonly vite: "^8.4.1";
  readonly "@vitejs/plugin-react": "^6.3.1";
  readonly tailwindcss: "^4.3.5";
  readonly "@tailwindcss/vite": "^4.3.5";
  readonly typescript: "^7.0.2";
  readonly astro: "^7.4.14";
  readonly vue: "^3.5.47";
  readonly "@vitejs/plugin-vue": "^6.1.1";
  readonly "vue-tsc": "^3.4.1";
  readonly svelte: "^5.60.2";
  readonly "@sveltejs/vite-plugin-svelte": "^7.3.3";
  readonly "svelte-check": "^4.7.9";
  readonly serve: "^14.2.8";
};
type ExportConstraints = {
  noScript?: boolean;
};
type Diagnostic = {
  code: "SCRIPT_REQUIRED" | "UNSUPPORTED_FEATURE" | "APPROXIMATED_FEATURE";
  severity: "error" | "warning";
  message: string;
  suggestion: string;
  elementId?: string;
  trackId?: string;
  timelineId?: string;
};
type ExportReport = {
  version: 1;
  targetId: string;
  decision: "allow" | "review" | "block";
  requiresScript: boolean;
  triggers: string[];
  sampled: string[];
  install: string[];
  omittedIds: string[];
  issues: Diagnostic[];
};
/** Static requirements of the visible project, not a browser parity measurement. */
export declare function analyzeExport(project: Project, options: ExportOptions, constraints?: ExportConstraints): ExportReport;
/**
 * Class names carry the project's name (ADR 0014), so two exports on one page keep their own
 * rules and re-exporting a project gives the same names: `ms-hero-entrance` for the stage,
 * `ms-hero-entrance__headline` for a layer, `ms-hero-entrance--pin` for a pinned section.
 * Element ids never contain "__" and slugs never contain "--", so the three can't collide.
 */
export declare const stageClass: (project: Project) => string;
export declare const elementClass: (project: Project, id: string) => string;
export declare const pinClass: (project: Project) => string;
type CssOptions = {
  /** A whole page centres the stage on the body; a component styles only itself. */
  page: boolean;
  /** Motion renders on its next frame, so its exports start elements at their first keyframe in CSS. */
  startingState: boolean;
};
/** Plain CSS for the stage and every element, one class per element. */
export declare function generateCss(project: Project, options: CssOptions): string;
/**
 * Format every file with Prettier (default settings, the ones a fresh project gets). Prettier's
 * standalone build and plugins load on first use, so the editor only pays for them on export,
 * and the large TypeScript parser only for TypeScript exports.
 */
export declare function formatBundle(bundle: ExportBundle): Promise<ExportBundle>;
export declare const GSAP_VERSION: string;
export declare const GSAP_CDN: string;
/** @gsap/react's useGSAP hook, for React exports. */
export declare const GSAP_REACT_VERSION = "2.1.2";
export declare const MOTION_VERSION: string;
export declare const MOTION_CDN: string;
/** "Hero entrance" → "hero-entrance". */
export declare const slug: (name: string) => string;
/** "Hero entrance" → "HeroEntrance"; a name starting with a digit gets an "Animation" prefix. */
export declare function componentName(name: string): string;
/**
 * The bundle as a ZIP: every file inside one folder named after the bundle, so unzipping gives
 * `hero-entrance-react-css-gsap-js/package.json` and so on. Timestamps are fixed, so the same
 * export always makes the same bytes.
 */
export declare function zipBundle(bundle: ExportBundle): Uint8Array<ArrayBuffer>;
type MotionSlot = {
  name: string;
  required: true;
  properties: ("x" | "y" | "opacity" | "behavior")[];
};
export declare const MANIFEST = "motion-manifest.json";
type IntegrationMode = "binding" | "component";
type Manifest = {
  version: 1;
  mode: IntegrationMode;
  projectDigest: string;
  artifactDigest: string;
  targetId: string;
  entry: string;
  slots: MotionSlot[];
  files: {
    path: string;
    role: string;
    sha256: string;
  }[];
  css: string[];
  assets: string[];
  install: string[];
  omittedIds: string[];
  instructions: string;
  cleanup: string;
  assumptions: string[];
};
type Delivery = ExportBundle & {
  manifest: Manifest;
};
export declare function artifactDigest(manifest: Omit<Manifest, "artifactDigest">): Promise<string>;
/** Hash only formatted, deliverable bytes. The manifest does not include itself. */
export declare function createDelivery(input: Project, options: ExportOptions, mode: IntegrationMode, policy?: ExportConstraints & {
  acceptApproximation?: boolean;
}): Promise<Delivery>;
export declare const REVIEW_WIDTHS: readonly [375, 768, 1440];
type Measurement = {
  slot: string;
  property: "x" | "y" | "opacity";
  expected: number;
  tolerance: number;
};
type ReferenceFrame = {
  time: number;
  values: Measurement[];
};
/** Each controlled wrapper lives in its own row. Offsets start at its own resting bounds. */
export declare function referenceFrames(input: Project, manifest: Manifest, reduced: boolean): {
  duration: number;
  wrappers: {
    name: string;
    width: number;
    height: number;
  }[];
  frames: ReferenceFrame[];
  durations: number[];
};
export declare function referencePage(project: Project): {
  html: string;
  css: string;
};
export declare function probeTimes(project: Project, limit: number): number[];
type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};
export type LayerBounds = Rect & {
  id: string;
  parent: string | null;
  opacity: number;
  missing: boolean;
  clips: boolean;
};
export type SceneMetrics = {
  stage: Rect;
  layers: LayerBounds[];
};
export type SceneIssue = {
  elementId: string;
  code: string;
  severity: "warning" | "error" | "incomplete";
  message: string;
  path: string;
  suggestion: string;
};
export type VisualFrame = SceneMetrics & {
  width: number;
  time: number;
  png: string;
  diff?: string;
  changedPixels?: number;
  issues: SceneIssue[];
};
export type VisualReport = {
  version: 1;
  projectId: string;
  revision: number;
  digest: string;
  artifactDigest?: string;
  mode: "frame" | "sheet" | "preview";
  source: "artifact" | "reference";
  browser: string;
  scale: 1;
  height: number;
  reduced: boolean;
  assets: "ready" | "missing";
  frames: VisualFrame[];
  status: "passed" | "failed" | "incomplete";
};
export declare function diagnoseScene(scene: SceneMetrics, width: number, height: number, terminal: boolean, expected?: SceneMetrics): SceneIssue[];
export declare const rate = 48000;
export declare function clicks(durationMs: number, times: number[]): Float32Array<ArrayBuffer>;
export declare function waveform(data: Float32Array): {
  peaks: number[];
  suggestions: {
    atMs: number;
    confidence: number;
  }[];
};
export declare function mixAudio(durationMs: number, tracks: {
  data: Float32Array;
  trimMs: number;
  atMs: number;
  fadeMs: number;
  gain: number;
}[]): Float32Array<ArrayBuffer>;
export declare function wav(data: Float32Array): Uint8Array<ArrayBuffer>;
export declare function decodeWav(bytes: Uint8Array): Float32Array<ArrayBuffer>;
export type Cue = {
  startMs: number;
  endMs: number;
  text: string;
};
export type Scene = {
  inMs: number;
  durationMs: number;
  fadeMs: number;
};
export type Sidecar = {
  version: 1;
  scenes: Scene[];
  captions: Cue[];
  burn: boolean;
  beats: number[];
};
export declare function mediaTimeline(duration: number, sidecar: Sidecar): {
  vtt: string;
  at(t: number): {
    caption?: string;
    layers: {
      time: number;
      opacity: number;
    }[];
  };
};
export declare function mediaArchive(files: Record<string, Uint8Array>): Uint8Array<ArrayBuffer>;
export type MediaPlan = {
  version: 1;
  rangeMs: [number, number];
  fps: {
    num: number;
    den: number;
  };
  width: number;
  height: number;
  format: "png-sequence" | "webm" | "mp4" | "gif";
  alpha: boolean;
};
export declare function mediaClock(plan: MediaPlan): {
  count: number;
  pixels: number;
  estimatedBytes: number;
  time(i: number): number;
};
export declare const frameName: (i: number) => string;
export declare function mediaSource(project: Project): (time: number) => {
  html: string;
  css: string;
  width: number;
  height: number;
  vars: Record<string, string>;
  values: [string, Partial<Record<"blur" | "x" | "y" | "maskRadius" | "maskX" | "maskY" | "wipe" | "borderRadius" | "strokeWidth" | "contrast" | "polygonMix" | "gradientMix" | "shadowMix" | "opacity" | "scale" | "rotate" | "backgroundColor" | "draw" | "shape" | "brightness" | "saturate" | "grayscale" | "along", import("@motion-studio/core").PropertyValue>>][];
};
export type MediaFrame = {
  plan: MediaPlan;
  layers: {
    source: ReturnType<ReturnType<typeof mediaSource>>;
    opacity: number;
  }[];
  caption?: string;
  video?: string;
};
export declare function rasterFrame({ plan, layers, caption, video }: MediaFrame): Promise<string>;
/** Every target: each framework × styling × engine × language in the adapter registry. */
export declare const EXPORT_TARGETS: ExportOptions[];
/**
 * Generate an export: a project that runs as it is, with its package.json and README. The result
 * is correct but unformatted; run formatBundle (async, loads Prettier) before showing or saving it.
 * Hidden layers are left out, as `leftOut` lists (core's withoutHidden).
 */
export declare function exportProject(input: Project, options?: ExportOptions, policy?: ExportConstraints & {
  acceptApproximation?: boolean;
}): ExportBundle;
export type { Delivery, Engine, ExportBundle, ExportConstraints, ExportFile, ExportImageAsset, ExportImageAssets, ExportOptions, ExportReport, FileLanguage, Framework, IntegrationMode, Language, Manifest, Measurement, ReferenceFrame, Styling };