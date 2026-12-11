// Type-checked by specs/types.test.ts against the installed packages, with `skipLibCheck` off so
// the published declaration files are checked too. It is never run.
import {
  loadProject,
  sampleProject,
  SCHEMA_VERSION,
  type AnimationPlayer,
  type FrameValues,
  type Project,
} from "@motion-studio/core";
import {
  checkCompatibility,
  createGsapPlayer,
  createMotionPlayer,
  GSAP_ENGINE,
  type CompatibilityIssue,
} from "@motion-studio/engines";
import {
  EXPORT_TARGETS,
  exportProject,
  formatBundle,
  targetId,
  zipBundle,
  type ExportBundle,
  type ExportOptions,
} from "@motion-studio/exporters";

export const version: number = SCHEMA_VERSION;

export function open(json: string): Project {
  const result = loadProject(JSON.parse(json) as unknown);
  if (!result.ok) throw new Error(result.error.message);
  return result.project;
}

export function frame(project: Project, ms: number): FrameValues {
  return sampleProject(project, ms);
}

export function play(project: Project, root: ParentNode, engine: "gsap" | "motion") {
  const resolveTarget = (id: string) => root.querySelector(`[data-ms-id="${id}"]`);
  const player: AnimationPlayer =
    engine === "gsap"
      ? createGsapPlayer({ project, resolveTarget })
      : createMotionPlayer({ project, resolveTarget });
  player.play();
  return player;
}

export function issues(project: Project): CompatibilityIssue[] {
  return checkCompatibility(project, GSAP_ENGINE);
}

export async function exportAll(project: Project): Promise<Map<string, Uint8Array>> {
  const zips = new Map<string, Uint8Array>();
  for (const options of EXPORT_TARGETS) {
    const bundle: ExportBundle = await formatBundle(exportProject(project, options));
    zips.set(targetId(options), zipBundle(bundle));
  }
  return zips;
}

export const reactTypescript: ExportOptions = {
  framework: "react",
  styling: "tailwind",
  engine: "motion",
  language: "ts",
};
