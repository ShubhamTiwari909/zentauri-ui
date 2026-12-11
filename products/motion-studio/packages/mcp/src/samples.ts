import { loadProject, type Project, type ProjectInput } from "@motion-studio/core";
import { SAMPLE_PROJECTS, TOUR_PROJECTS } from "@motion-studio/fixtures";

/** The samples and the feature tour (ADR 0024), described by what they use. */

export type SampleKind = "sample" | "tour";

const ALL: Record<string, { kind: SampleKind; project: ProjectInput }> = {
  ...Object.fromEntries(
    Object.entries(SAMPLE_PROJECTS).map(([id, project]) => [
      id,
      { kind: "sample" as const, project },
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(TOUR_PROJECTS).map(([id, project]) => [id, { kind: "tour" as const, project }]),
  ),
};

export const SAMPLE_IDS = Object.keys(ALL) as [string, ...string[]];
export const TOUR_IDS = Object.keys(TOUR_PROJECTS) as [string, ...string[]];

const sorted = (values: Iterable<string>) => [...new Set(values)].sort();

function easeKind(ease: unknown): string {
  if (ease === undefined) return "linear";
  if (typeof ease === "string") return ease;
  if (Array.isArray(ease)) return "cubic-bezier";
  return "spring";
}

/** What a sample demonstrates, worked out from the project itself so it can't go stale. */
function describe(project: Project) {
  const tracks = project.timelines.flatMap((timeline) => timeline.tracks);
  // Tour samples open with a hint layer that says what they show.
  const hint = project.elements.find((element) => element.id === "hint");
  return {
    name: project.project.name,
    ...(hint?.type === "text" && { about: hint.content }),
    size: `${project.project.width}×${project.project.height}`,
    elements: project.elements.length,
    elementTypes: sorted(project.elements.map((element) => element.type)),
    triggers: sorted(project.timelines.map((timeline) => timeline.trigger.type)),
    properties: sorted(tracks.map((track) => track.property)),
    eases: sorted(tracks.flatMap((track) => track.keyframes.map((key) => easeKind(key.ease)))),
    stagger: sorted(
      tracks.flatMap((track) =>
        track.stagger
          ? [track.stagger.by ? `text by ${track.stagger.by}` : `group from ${track.stagger.from}`]
          : [],
      ),
    ),
  };
}

function parsed(id: string): Project {
  const entry = ALL[id];
  if (!entry) throw new Error(`No sample "${id}". Samples: ${SAMPLE_IDS.join(", ")}.`);
  const result = loadProject(entry.project);
  if (!result.ok) throw result.error;
  return result.project;
}

export function listSamples(kind?: SampleKind) {
  return SAMPLE_IDS.filter((id) => !kind || ALL[id]!.kind === kind).map((id) => ({
    id,
    kind: ALL[id]!.kind,
    ...describe(parsed(id)),
  }));
}

/** A sample as a complete, valid project file (defaults filled in). */
export function getSample(id: string): Project {
  return parsed(id);
}
