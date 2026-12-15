import type { Project } from "@motion-studio/core";
import type { Engine, ExportOptions, Framework, Language, Styling } from "../types";
import { VERSIONS, type PackageName } from "../versions";
import { astro } from "./astro";
import { gsap, keyframes, motion, waapi } from "./engines";
import { react } from "./react";
import { file, json } from "./shared";
import { css, modules, tailwind } from "./stylings";
import { svelte } from "./svelte";
import type {
  EngineAdapter,
  FrameworkAdapter,
  ProjectFile,
  ProjectLayout,
  StylingAdapter,
  Target,
} from "./types";
import { vanilla } from "./vanilla";
import { vue } from "./vue";

/**
 * The registry (ADR 0020): one adapter per framework, styling and engine, in the order targets
 * are listed. The records' types make it complete: every Framework, Styling and Engine needs an
 * adapter here before it compiles.
 */
export const FRAMEWORKS: Record<Framework, FrameworkAdapter> = {
  vanilla,
  react,
  astro,
  vue,
  svelte,
};
export const STYLINGS: Record<Styling, StylingAdapter> = { css, tailwind, modules };
export const ENGINES: Record<Engine, EngineAdapter> = { gsap, motion, waapi, keyframes };
export const LANGUAGES: readonly Language[] = ["js", "ts"];

const keys = <K extends string>(record: Record<K, unknown>) => Object.keys(record) as K[];

/** Every target: each framework × each styling it supports × engine × language. */
export const allTargets = (): ExportOptions[] =>
  keys(FRAMEWORKS).flatMap((framework) =>
    keys(STYLINGS)
      .filter((styling) => FRAMEWORKS[framework].stylings.includes(styling))
      .flatMap((styling) =>
        keys(ENGINES).flatMap((engine) =>
          LANGUAGES.map((language) => ({ framework, styling, engine, language })),
        ),
      ),
  );

/** The adapters for one target. */
export const targetFor = (options: ExportOptions): Target => ({
  options,
  framework: FRAMEWORKS[options.framework],
  styling: STYLINGS[options.styling],
  engine: ENGINES[options.engine],
  ts: options.language === "ts",
});

const deps = (names: readonly PackageName[], versions: Partial<Record<PackageName, string>> = {}) =>
  Object.fromEntries([...names].sort().map((name) => [name, versions[name] ?? VERSIONS[name]]));

function packageJson(
  project: Project,
  target: Target,
  layout: ProjectLayout,
  name: string,
): ProjectFile {
  const { scripts, dependencies, devDependencies, versions } = target.framework.manifest(
    target,
    layout,
  );
  return file(
    "package.json",
    "json",
    json({
      name,
      version: "0.0.0",
      private: true,
      description: `${project.project.name}, exported from Motion Studio.`,
      type: "module",
      scripts,
      ...(dependencies.length > 0 && { dependencies: deps(dependencies, versions) }),
      ...(devDependencies.length > 0 && { devDependencies: deps(devDependencies, versions) }),
    }),
    "Scripts and exact package versions.",
  );
}

/** Every file of a runnable project for the target, without the README. */
export function projectLayout(project: Project, target: Target, name: string): ProjectLayout {
  const layout = target.framework.layout(project, target);
  return { ...layout, files: [...layout.files, packageJson(project, target, layout, name)] };
}

/** Runtime packages to add to an existing project, with exact versions; none for a build-free page. */
export function installPackages(
  target: Target,
  layout: Pick<ProjectLayout, "buildFree">,
): string[] {
  if (layout.buildFree) return [];
  return target.engine
    .packages(target.framework.runtime)
    .map((name) => `${name}@${VERSIONS[name].replace(/^\^/, "")}`);
}

export type { EngineAdapter, FrameworkAdapter, StylingAdapter, Target } from "./types";
