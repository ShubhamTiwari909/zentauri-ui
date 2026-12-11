import { bakeAlong } from "./path-follow";
import { staggerDelays } from "./sample";
import type { Project, Track } from "./schema";
import { staggerChildren } from "./split";
import { ancestorsOf } from "./tree";

/**
 * Locked and hidden layers (schema v7). Both pass down: a layer inside a locked or hidden group
 * is locked or hidden too.
 */
const flagged = (project: Project, id: string, flag: "locked" | "hidden") => {
  const element = project.elements.find((candidate) => candidate.id === id);
  if (!element) return false;
  return element[flag] === true || ancestorsOf(project, id).some((group) => group[flag] === true);
};

/** The canvas can't select or move this layer: it, or a group around it, is locked. */
export const isLocked = (project: Project, id: string) => flagged(project, id, "locked");

/** This layer isn't drawn or exported: it, or a group around it, is hidden. */
export const isHidden = (project: Project, id: string) => flagged(project, id, "hidden");

export type LeftOut = {
  /** Names of the hidden layers left out, outermost only: a hidden group stands for its layers. */
  layers: string[];
  /** Names of timelines left out because their trigger is a hidden layer. */
  timelines: string[];
};

/**
 * The project as exports and Try mode show it: hidden layers, everything inside them and their
 * tracks are left out. A timeline that a hidden layer triggers or measures is left out too, since
 * nothing on the page could start it. Two things are kept as the editor plays them:
 * - a layer following a hidden path still follows it, so a path can be an invisible guide;
 * - a group's stagger keeps every child's delay, as if the hidden ones were still there.
 * A project with nothing hidden comes back unchanged.
 */
export function withoutHidden(input: Project): { project: Project; leftOut: LeftOut } {
  const hidden = new Set(
    input.elements.filter((element) => isHidden(input, element.id)).map((element) => element.id),
  );
  if (hidden.size === 0) return { project: input, leftOut: { layers: [], timelines: [] } };

  const project = bakeAlong(input);
  const leftOutTimelines: string[] = [];
  const timelines = project.timelines.flatMap((timeline) => {
    const trigger = timeline.trigger;
    if ("target" in trigger && hidden.has(trigger.target)) {
      leftOutTimelines.push(timeline.name);
      return [];
    }
    const tracks = timeline.tracks.flatMap((track): Track[] => {
      if (hidden.has(track.target)) return [];
      if (!track.stagger) return [track];
      const children = staggerChildren(project, track.target);
      if (!children.some((child) => hidden.has(child))) return [track];
      // Spell the stagger out per child, so the visible ones keep their delays.
      const delays = staggerDelays(track.stagger, children.length);
      const { stagger: _stagger, ...rest } = track;
      return children.flatMap((child, i) =>
        hidden.has(child)
          ? []
          : [
              {
                ...rest,
                id: `${track.id}--${child}`,
                target: child,
                keyframes: track.keyframes.map((key) => ({ ...key, t: key.t + delays[i]! })),
              },
            ],
      );
    });
    // A timeline that only animated hidden layers goes with them.
    return tracks.length === 0 && timeline.tracks.length > 0 ? [] : [{ ...timeline, tracks }];
  });

  return {
    project: {
      ...project,
      elements: project.elements.filter((element) => !hidden.has(element.id)),
      timelines,
    },
    leftOut: {
      layers: input.elements
        .filter(
          (element) => element.hidden && !ancestorsOf(input, element.id).some((g) => g.hidden),
        )
        .map((element) => element.name),
      timelines: leftOutTimelines,
    },
  };
}
