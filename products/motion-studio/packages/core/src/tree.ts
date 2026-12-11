import { staggerDelays } from "./sample";
import type { MotionElement, Project, Track } from "./schema";
import { bakeAlong } from "./path-follow";

/**
 * Groups (schema v3). Elements stay a flat list; `parentId` builds the tree. Among siblings, array
 * order is stacking order: later draws on top. A child's frame is relative to its group.
 */
export function childrenOf(project: Project, parentId: string | undefined): MotionElement[] {
  return project.elements.filter((element) => element.parentId === parentId);
}

export function descendantsOf(project: Project, id: string): MotionElement[] {
  const out: MotionElement[] = [];
  const visit = (parentId: string) => {
    for (const child of childrenOf(project, parentId)) {
      out.push(child);
      visit(child.id);
    }
  };
  visit(id);
  return out;
}

/** Ancestors from the nearest group outward. */
export function ancestorsOf(project: Project, id: string): MotionElement[] {
  const byId = new Map(project.elements.map((element) => [element.id, element]));
  const out: MotionElement[] = [];
  let at = byId.get(id)?.parentId;
  while (at) {
    const parent = byId.get(at);
    if (!parent) break;
    out.push(parent);
    at = parent.parentId;
  }
  return out;
}

/** The element's top-left on the artboard: its frame plus every group's offset (no transforms). */
export function artboardOrigin(project: Project, id: string): { x: number; y: number } {
  const element = project.elements.find((candidate) => candidate.id === id);
  if (!element) return { x: 0, y: 0 };
  return ancestorsOf(project, id).reduce(
    (origin, group) => ({ x: origin.x + group.frame.x, y: origin.y + group.frame.y }),
    { x: element.frame.x, y: element.frame.y },
  );
}

/**
 * The project as engines play it. Static rotation (frame.rotation) folds into rotate tracks: a
 * rotate track's values gain the element's rotation, and a rotated element without one gets a
 * held track in a load timeline. Engines then own every transform, so a static rotation never
 * fights an animated one. A staggered rotate track folds its children's rotation when they all
 * share it; otherwise it becomes one track per child, each with its own.
 */
export function resolveForPlayback(input: Project): Project {
  // A layer following a path plays as X, Y and Rotate tracks (schema v6), which rotation folds into.
  const project = bakeAlong(input);
  const rotated = project.elements.filter((element) => element.frame.rotation);
  if (rotated.length === 0) return project;

  const rotation = (id: string) =>
    project.elements.find((element) => element.id === id)?.frame.rotation ?? 0;
  const childrenIds = (id: string) =>
    project.elements.filter((element) => element.parentId === id).map((element) => element.id);
  const shift = (track: Track, offset: number): Track =>
    offset === 0
      ? track
      : {
          ...track,
          keyframes: track.keyframes.map((key) => ({ ...key, v: (key.v as number) + offset })),
        };

  const animated = new Set<string>();
  const timelines = project.timelines.map((timeline) => ({
    ...timeline,
    tracks: timeline.tracks.flatMap((track): Track[] => {
      if (track.property !== "rotate") return [track];
      if (!track.stagger) {
        animated.add(track.target);
        return [shift(track, rotation(track.target))];
      }
      const children = childrenIds(track.target);
      children.forEach((id) => animated.add(id));
      const offsets = children.map(rotation);
      if (offsets.every((offset) => offset === offsets[0])) return [shift(track, offsets[0] ?? 0)];
      // Children tilted differently can't share one staggered track: give each its own.
      const delays = staggerDelays(track.stagger, children.length);
      return children.map((id, i) => {
        const { stagger: _stagger, ...rest } = track;
        return shift(
          {
            ...rest,
            id: `${track.id}--${id}`,
            target: id,
            keyframes: track.keyframes.map((key) => ({ ...key, t: key.t + delays[i]! })),
          },
          offsets[i]!,
        );
      });
    }),
  }));

  const held: Track[] = rotated
    .filter((element) => !animated.has(element.id))
    .map((element) => ({
      id: `${element.id}--rotation`,
      target: element.id,
      property: "rotate",
      keyframes: [{ t: 0, v: element.frame.rotation! }],
    }));
  if (held.length > 0) {
    let load = timelines.findIndex((timeline) => timeline.trigger.type === "load");
    if (load === -1) {
      const taken = new Set(timelines.map((timeline) => timeline.id));
      timelines.push({
        id: taken.has("main") ? "ms-load" : "main",
        name: "Main",
        trigger: { type: "load" },
        tracks: [],
        markers: [],
      });
      load = timelines.length - 1;
    }
    timelines[load] = { ...timelines[load]!, tracks: [...timelines[load]!.tracks, ...held] };
  }

  return {
    ...project,
    elements: project.elements.map((element) => {
      if (!element.frame.rotation) return element;
      const { rotation: _rotation, ...frame } = element.frame;
      return { ...element, frame };
    }),
    timelines,
  };
}
