import { withoutHidden, type Project } from "@motion-studio/core";
import { checkCompatibility } from "@motion-studio/engines";
import { slug } from "./naming";
import { generateReadme } from "./readme";
import { allTargets, installPackages, projectLayout, targetFor } from "./targets";
import { DEFAULT_EXPORT_OPTIONS, targetId, type ExportBundle, type ExportOptions } from "./types";

export { elementClass, generateCss, pinClass, stageClass } from "./css";
export { formatBundle } from "./format";
export { GSAP_CDN, GSAP_REACT_VERSION, GSAP_VERSION } from "./gsap-code";
export { MOTION_CDN, MOTION_VERSION } from "./motion-code";
export { componentName, slug } from "./naming";
export {
  DEFAULT_EXPORT_OPTIONS,
  targetId,
  type Engine,
  type ExportBundle,
  type ExportFile,
  type ExportOptions,
  type FileLanguage,
  type Framework,
  type Language,
  type Styling,
} from "./types";
export { VERSIONS } from "./versions";
export { zipBundle } from "./zip";

/** Every target: each framework × styling × engine × language in the adapter registry. */
export const EXPORT_TARGETS: ExportOptions[] = allTargets();

/**
 * Generate an export: a project that runs as it is, with its package.json and README. The result
 * is correct but unformatted; run formatBundle (async, loads Prettier) before showing or saving it.
 * Hidden layers are left out, as `leftOut` lists (core's withoutHidden).
 */
export function exportProject(
  input: Project,
  options: ExportOptions = DEFAULT_EXPORT_OPTIONS,
): ExportBundle {
  const { project, leftOut } = withoutHidden(input);
  const target = targetFor(options);
  const name = `${slug(project.project.name)}-${targetId(options)}`;
  const layout = projectLayout(project, target, name);
  const install = installPackages(target, layout);
  const readme = {
    path: "README.md",
    language: "markdown" as const,
    contents: generateReadme(project, target, layout, install),
  };
  return {
    name,
    options,
    main: layout.main,
    files: [...layout.files.map(({ note: _note, ...file }) => file), readme],
    issues: checkCompatibility(project, target.engine.info),
    install,
    buildFree: layout.buildFree,
    leftOut,
  };
}
