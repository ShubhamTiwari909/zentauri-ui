import type { Project } from "@motion-studio/core";
import { prepareExport, type ExportConstraints } from "./analysis";
export { analyzeExport, type ExportReport, type ExportConstraints } from "./analysis";
import { separateImages } from "./image-assets";
import { slug } from "./naming";
import { generateReadme } from "./readme";
import { allTargets, projectLayout } from "./targets";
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
  type ExportImageAsset,
  type ExportImageAssets,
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
  policy: ExportConstraints & { acceptApproximation?: boolean } = {},
): ExportBundle {
  const {
    project: visible,
    leftOut,
    target,
    compatibility,
    report,
  } = prepareExport(input, options, policy);
  if (
    report.decision === "block" ||
    (report.decision === "review" && !policy.acceptApproximation)
  ) {
    throw new Error(report.issues.map((issue) => issue.message).join(" "));
  }
  const projectSlug = slug(visible.project.name);
  const name = `${projectSlug}-${targetId(options)}`;
  const separate =
    options.images === "separate"
      ? separateImages(
          visible,
          `assets/motion-studio-${projectSlug}`,
          target.framework.buildFree?.(target) ?? false,
        )
      : undefined;
  const project = separate?.project ?? visible;
  const layout = projectLayout(project, target, name);
  const install = report.install;
  const readme = {
    path: "README.md",
    language: "markdown" as const,
    contents: generateReadme(project, target, layout, install, separate?.imageAssets),
  };
  return {
    name,
    options,
    main: layout.main,
    files: [...layout.files.map(({ note: _note, ...file }) => file), readme],
    ...(separate && { imageAssets: separate.imageAssets }),
    issues: compatibility,
    install,
    buildFree: layout.buildFree,
    leftOut,
  };
}

export {
  createDelivery,
  MANIFEST,
  artifactDigest,
  type Manifest,
  type IntegrationMode,
  type Delivery,
} from "./manifest";
export {
  referenceFrames,
  REVIEW_WIDTHS,
  type Measurement,
  type ReferenceFrame,
} from "./manifest/reference";
export * from "./visual";
export * from "./media-plan";
