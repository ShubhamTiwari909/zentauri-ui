import type { Project, Track } from "@motion-studio/core";

type Recipe = (draft: Project) => void;

/**
 * Parallax (Phase 9): layers drift at different speeds as the page scrolls. It is ordinary
 * project data: a scroll timeline named Parallax with one linear track per layer, so it plays
 * the same in the editor, Try mode and every export. A layer's depth, from −100 to 100, sets how
 * far it travels across the scroll; at the middle of the scroll every layer sits where it was
 * placed. Up and down (Y): positive depth sits further back and drifts down as the page scrolls;
 * negative comes forward and moves up faster. Sideways (X, Phase 10): positive drifts right and
 * negative left, so a layer whose Y already animates can still take part.
 */
export const PARALLAX_ID = "parallax";

export type ParallaxAxis = "y" | "x";

/** How far a layer at full depth travels each way, as a share of the artboard's size. */
const REACH = 0.25;
const reachOf = (project: Project, axis: ParallaxAxis) =>
  REACH * (axis === "x" ? project.project.width : project.project.height);
const isAxis = (property: string): property is ParallaxAxis => property === "x" || property === "y";
/** A scroll timeline's time is its progress × its length; the length itself doesn't matter. */
const LENGTH_MS = 1000;

const parallaxTimeline = (project: Project) =>
  project.timelines.find((timeline) => timeline.id === PARALLAX_ID);

const trackOf = (project: Project, elementId: string): Track | undefined =>
  parallaxTimeline(project)?.tracks.find(
    (track) => track.target === elementId && isAxis(track.property),
  );

/** Which way a layer drifts: from its parallax track, or undefined when it has none. */
export function parallaxAxis(project: Project, elementId: string): ParallaxAxis | undefined {
  const property = trackOf(project, elementId)?.property;
  return property && isAxis(property) ? property : undefined;
}

/** The layer the parallax scroll is measured against: its own, or the bottom-most top-level one. */
export function parallaxTarget(project: Project): string | undefined {
  const trigger = parallaxTimeline(project)?.trigger;
  if (trigger?.type === "scroll") return trigger.target;
  return project.elements.find((element) => !element.parentId)?.id;
}

/** A layer's depth, from its parallax track's travel; 0 when it has none. */
export function parallaxDepth(project: Project, elementId: string): number {
  const track = trackOf(project, elementId);
  const end = track?.keyframes.at(-1)?.v;
  if (!track || !isAxis(track.property) || typeof end !== "number") return 0;
  return Math.round((end / reachOf(project, track.property)) * 100);
}

/** Why a layer can't take a depth along this axis, or null when it can. */
export function parallaxBlocked(
  project: Project,
  elementId: string,
  axis: ParallaxAxis = "y",
): string | null {
  const element = project.elements.find((candidate) => candidate.id === elementId);
  if (!element) return "Select a layer first.";
  if (project.timelines.some((timeline) => timeline.trigger.type === "pin"))
    return "Parallax plays as the page scrolls, which a pinned project can't also do.";
  if (elementId === parallaxTarget(project))
    return `${element.name} measures the scroll for parallax, so it stays put. Give depth to the layers in front of it.`;
  const elsewhere = project.timelines.find(
    (timeline) =>
      timeline.id !== PARALLAX_ID &&
      timeline.tracks.some(
        (track) =>
          track.target === elementId && (track.property === axis || track.property === "along"),
      ),
  );
  if (elsewhere)
    return `${element.name}'s ${axis.toUpperCase()} already plays in ${elsewhere.name}, and a property plays in one timeline at most.`;
  return null;
}

/**
 * Set a layer's depth: its track in the Parallax timeline, Y or X, travels from −reach to +reach
 * across the scroll, linearly. It replaces the layer's track on the other axis. Depth 0 removes
 * the track, and the timeline goes with its last track.
 */
export function setParallax(
  project: Project,
  elementId: string,
  depth: number,
  axis: ParallaxAxis = "y",
): { recipe: Recipe } | { error: string } {
  const blocked = parallaxBlocked(project, elementId, axis);
  if (blocked) return { error: blocked };
  const target = parallaxTarget(project)!;
  const reach = Math.round((Math.max(-100, Math.min(100, depth)) / 100) * reachOf(project, axis));
  return {
    recipe: (draft) => {
      let timeline = draft.timelines.find((candidate) => candidate.id === PARALLAX_ID);
      if (!timeline) {
        if (reach === 0) return;
        timeline = {
          id: PARALLAX_ID,
          name: "Parallax",
          // From the artboard's top reaching the window's bottom to its bottom leaving the top.
          trigger: { type: "scroll", target, start: [0, 1], end: [1, 0] },
          tracks: [],
          markers: [],
        };
        draft.timelines.push(timeline);
      }
      timeline.tracks = timeline.tracks.filter(
        (track) => !(track.target === elementId && isAxis(track.property)),
      );
      if (reach !== 0) {
        timeline.tracks.push({
          id: `${elementId}-parallax`,
          target: elementId,
          property: axis,
          keyframes: [
            { t: 0, v: -reach },
            { t: LENGTH_MS, v: reach },
          ],
        });
      }
      if (timeline.tracks.length === 0)
        draft.timelines = draft.timelines.filter((candidate) => candidate.id !== PARALLAX_ID);
    },
  };
}
