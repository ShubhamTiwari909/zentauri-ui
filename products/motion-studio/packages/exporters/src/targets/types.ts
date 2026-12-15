import type { Project } from "@motion-studio/core";
import type { EngineInfo } from "@motion-studio/engines";
import type { Classes } from "../markup";
import type { ComponentOptions } from "../react";
import type { Engine, ExportFile, ExportOptions, Framework, Styling } from "../types";
import type { PackageName } from "../versions";

/**
 * Export targets as adapters (ADR 0020). A target is one framework, one styling, one engine and
 * one language. Everything particular to a framework, styling or engine lives in its adapter;
 * the rest of the exporters ask adapters for what they need and never test which one they have.
 * A new framework, styling or engine is a new adapter in the registry (targets/index.ts).
 */

/** A file plus the line the README uses to describe it. */
export type ProjectFile = ExportFile & { note: string };

export type ProjectLayout = {
  files: ProjectFile[];
  /** The file that holds the animation. */
  main: string;
  /** Can it run without installing anything (Vanilla, plain CSS, JavaScript)? */
  buildFree: boolean;
  /** Files to copy, to use the animation in another project. */
  copy: string[];
  /** For a page export: the element to copy from index.html, described in Markdown. */
  copyMarkup?: string;
};

/**
 * How a framework runs the animation (ADR 0021):
 * - "module": an ES module that plays on load and exports `destroy()` (Vanilla, Astro);
 * - "react": a React component that plays on mount and cleans up on unmount;
 * - "mount": an ES module exporting `play(stage)`, which a component calls once mounted and
 *   whose result it calls on unmount (Vue, Svelte). Nothing runs on import.
 */
export type Runtime = "module" | "react" | "mount";

export type EngineAdapter = {
  readonly id: Engine;
  /** Its name in prose: "GSAP". */
  readonly name: string;
  /** Its name and the version exports pin, for READMEs: "GSAP 3.15.1". */
  readonly label: string;
  /** What it plays exactly, approximates or can't play (from @motion-studio/engines). */
  readonly info: EngineInfo;
  /** Does the stylesheet set each element's first keyframe? Needed when the engine can't set it before its first frame. */
  readonly startingState: boolean;
  /** Packages the animation imports at runtime. */
  packages(runtime: Runtime): PackageName[];
  /** For a page with nothing to build: the import map that loads the engine from a CDN. */
  importMap(project: Project): Record<string, string>;
  /** The animation as an ES module that exports `timeline` and `destroy()`. */
  module(project: Project, ts: boolean): string;
  /** The animation as an ES module that exports `play(stage)`, for the "mount" runtime. */
  mountModule(project: Project, ts: boolean): string;
  /** The animation as a React function component (the "react" runtime). */
  component(project: Project, options: ComponentOptions): string;
  /**
   * The animation's own stylesheet, for an engine that plays from CSS (CSS keyframes), or null.
   * Frameworks write it beside the animation and load it.
   */
  stylesheet(project: Project): string | null;
  /** Does the project need a script? CSS keyframes only for triggered timelines; others always. */
  script(project: Project): boolean;
  readonly samplesSprings?: boolean;
  readonly scriptOnlyForTriggers?: boolean;
  /** The README's sentence on when it plays and how it cleans up. */
  cleanup(runtime: Runtime, interactive: boolean): string;
};

type StylingBase = {
  readonly id: Styling;
  /** Its name in READMEs: "plain CSS". */
  readonly label: string;
  /** Can a page styled this way run with nothing to build? */
  readonly buildFree: boolean;
  /** The classes the markup carries. `startingState` adds each element's first keyframe. */
  classes(project: Project, startingState: boolean): Classes;
  /** The Vite plugin it needs, which Astro takes too, or null. */
  readonly plugin: { name: string; import: string; call: string } | null;
  /** Packages it needs in a project with a build. */
  readonly packages: PackageName[];
  /** An extra step for using the animation in another project, or null. */
  readonly readmeStep: string | null;
};

/** The animation has a stylesheet of its own rules, which another page copies with it. */
export type StylesheetStyling = StylingBase & {
  readonly utilities: false;
  /**
   * CSS Modules: the stylesheet is a module and the markup binds each class from it, so the
   * classes are local to the component. Frameworks that support it bind classes their own way.
   */
  readonly modules: boolean;
  /** The animation's own stylesheet. `startingState` adds each element's first keyframe. */
  stylesheet(project: Project, startingState: boolean): string;
};

/** Utility classes in the markup carry the styles (Tailwind); a page loads an entry stylesheet. */
export type UtilityStyling = StylingBase & {
  readonly utilities: true;
  /** The stylesheet a page loads before the animation: the utilities' own, and the page centring. */
  entry(project: Project): string;
  /** How file notes describe it. */
  readonly notes: {
    /** "Tailwind utility classes", after "styled with". */
    readonly markup: string;
    /** What the entry stylesheet does. */
    readonly entry: string;
    /** What another page needs instead of the entry stylesheet. */
    readonly ownPage: string;
  };
};

export type StylingAdapter = StylesheetStyling | UtilityStyling;

export type Target = {
  readonly options: ExportOptions;
  readonly framework: FrameworkAdapter;
  readonly styling: StylingAdapter;
  readonly engine: EngineAdapter;
  readonly ts: boolean;
};

export type Manifest = {
  scripts: Record<string, string>;
  dependencies: PackageName[];
  devDependencies: PackageName[];
  /** Versions that differ from VERSIONS for this framework, such as an older TypeScript. */
  versions?: Partial<Record<PackageName, string>>;
};

export type FrameworkAdapter = {
  readonly id: Framework;
  /** How READMEs describe what it exports: "a React component". */
  readonly label: string;
  /** The same, when the engine needs no script (CSS keyframes, load only): "plain HTML". */
  readonly scriptFreeLabel?: string;
  readonly runtime: Runtime;
  /** The stylings it exports with, in order. Targets are only these combinations. */
  readonly stylings: readonly Styling[];
  /** Every file of a project that runs as it is, except package.json and the README. */
  layout(project: Project, target: Target): ProjectLayout;
  /** Whether this target serves files without a bundler. */
  buildFree?(target: Target): boolean;
  /** package.json's scripts and packages. */
  manifest(target: Target, layout: ProjectLayout): Manifest;
  /** README lines showing the export used in another project's code, if it's a component. */
  usage(project: Project): string[];
};
