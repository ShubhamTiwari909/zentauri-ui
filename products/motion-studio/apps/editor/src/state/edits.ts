import { produce } from "immer";
import {
  descendantsOf,
  isSpring,
  isFilterProperty,
  ProjectSchema,
  PROPERTIES,
  SCHEMA_VERSION,
  sampleTrack,
  springSettleTime,
  type AnimatableProperty,
  type Ease,
  type MotionElement,
  type Project,
  type PropertyValue,
  type Stagger,
  type Timeline,
  type Track,
  type Trigger,
} from "@motion-studio/core";
import { animatedProperties } from "../lib/project";

/**
 * Edits as Immer recipes over the project. Each keeps the schema's rules (ADR 0001): unique
 * kebab-case ids, one track per property, keyframe times strictly increasing.
 */
type Recipe = (draft: Project) => void;

export type NewElementType = "text" | "rect" | "ellipse";

/** A fresh id like "text-3" that no element or track uses yet. */
export function uniqueId(project: Project, base: string): string {
  const taken = new Set([
    ...project.elements.map((element) => element.id),
    ...project.timelines.flatMap((timeline) => timeline.tracks.map((track) => track.id)),
  ]);
  for (let n = 1; ; n++) {
    const id = `${base}-${n}`;
    if (!taken.has(id)) return id;
  }
}

const NEW_ELEMENT: Record<NewElementType, { name: string; size: [number, number] }> = {
  text: { name: "Text", size: [480, 64] },
  rect: { name: "Rectangle", size: [240, 160] },
  ellipse: { name: "Ellipse", size: [200, 200] },
};

/** A new element centred on the artboard, on top of the stack. Returns its id. */
export function addElement(project: Project, type: NewElementType): { id: string; recipe: Recipe } {
  const id = uniqueId(project, type);
  const { name, size } = NEW_ELEMENT[type];
  const frame = {
    x: Math.round((project.project.width - size[0]) / 2),
    y: Math.round((project.project.height - size[1]) / 2),
    width: size[0],
    height: size[1],
  };
  // "ellipse-3" is named "Ellipse 3", so the name and id agree.
  const count = id.split("-").at(-1);
  const element: MotionElement =
    type === "text"
      ? {
          id,
          type,
          name: `${name} ${count}`,
          frame,
          content: "New text",
          style: { fontSize: 48, fontWeight: 700, color: "#16130f" },
        }
      : {
          id,
          type,
          name: `${name} ${count}`,
          frame,
          style: { backgroundColor: type === "ellipse" ? "#ff6a3d" : "#16130f" },
        };
  return { id, recipe: (draft) => void draft.elements.push(element) };
}

/**
 * An image layer from a picture the user chose, embedded as a data URL so the project file and
 * every export stay self-contained. Scaled to fit within 60% of the artboard, centred.
 */
export function addImageElement(
  project: Project,
  image: { src: string; alt: string; width: number; height: number },
): { id: string; recipe: Recipe } {
  const id = uniqueId(project, "image");
  const fit = Math.min(
    1,
    (project.project.width * 0.6) / image.width,
    (project.project.height * 0.6) / image.height,
  );
  const width = Math.max(1, Math.round(image.width * fit));
  const height = Math.max(1, Math.round(image.height * fit));
  const element: MotionElement = {
    id,
    type: "image",
    name: image.alt || `Image ${id.split("-").at(-1)}`,
    src: image.src,
    alt: image.alt,
    frame: {
      x: Math.round((project.project.width - width) / 2),
      y: Math.round((project.project.height - height) / 2),
      width,
      height,
    },
    style: {},
  };
  return { id, recipe: (draft) => void draft.elements.push(element) };
}

/**
 * Add an imported SVG (schema v5): one path layer, or a group of them named after the file,
 * centred and sized to fit 60% of the artboard. Every path shares the file's viewBox and the
 * group's frame, so the shapes keep their places. Returns the new layer's id.
 */
export function addSvgElements(
  project: Project,
  svg: {
    name: string;
    viewBox: [number, number, number, number];
    shapes: {
      name: string;
      d: string;
      stroke?: string;
      strokeWidth?: number;
      strokeLinecap?: "butt" | "round" | "square";
      fill?: string;
    }[];
  },
): { id: string; recipe: Recipe } {
  const [, , boxWidth, boxHeight] = svg.viewBox;
  const fit = Math.min(
    (project.project.width * 0.6) / boxWidth,
    (project.project.height * 0.6) / boxHeight,
  );
  const width = Math.max(1, Math.round(boxWidth * fit));
  const height = Math.max(1, Math.round(boxHeight * fit));
  const frame = {
    x: Math.round((project.project.width - width) / 2),
    y: Math.round((project.project.height - height) / 2),
    width,
    height,
  };
  const taken = new Set([
    ...project.elements.map((element) => element.id),
    ...project.timelines.flatMap((timeline) => timeline.tracks.map((track) => track.id)),
  ]);
  const fresh = (base: string) => {
    for (let n = 1; ; n++) {
      const id = `${base}-${n}`;
      if (!taken.has(id)) {
        taken.add(id);
        return id;
      }
    }
  };
  const single = svg.shapes.length === 1;
  const groupId = single ? null : fresh("svg");
  const paths: MotionElement[] = svg.shapes.map((shape) => {
    const { name, d, ...look } = shape;
    return {
      id: fresh("path"),
      type: "path",
      name: single ? svg.name : name,
      d,
      viewBox: svg.viewBox,
      frame: single ? frame : { x: 0, y: 0, width, height },
      style: look,
      ...(groupId && { parentId: groupId }),
    };
  });
  const group: MotionElement[] = groupId
    ? [{ id: groupId, type: "group", name: svg.name, frame, style: {} }]
    : [];
  return {
    id: groupId ?? paths[0]!.id,
    recipe: (draft) => void draft.elements.push(...group, ...paths),
  };
}

/**
 * Duplicate an element (a group with everything inside it), with its tracks, offset by 24 px.
 * The copy sits just above the original among its siblings.
 */
export function duplicateElement(
  project: Project,
  elementId: string,
): { id: string; recipe: Recipe } | null {
  const source = project.elements.find((element) => element.id === elementId);
  if (!source) return null;
  const subtree = [source, ...descendantsOf(project, elementId)];
  // Fresh ids for the whole subtree, reserved one by one so they never collide.
  const reserved: Project = { ...project, elements: [...project.elements] };
  const idMap = new Map<string, string>();
  for (const element of subtree) {
    const id = uniqueId(reserved, element.type);
    idMap.set(element.id, id);
    reserved.elements.push({ ...element, id });
  }
  const id = idMap.get(elementId)!;
  return {
    id,
    recipe: (draft) => {
      // Drafts are proxies; the project is plain JSON, so a JSON copy is exact.
      const copies: MotionElement[] = subtree.map((element) => {
        const copy: MotionElement = JSON.parse(JSON.stringify(element));
        copy.id = idMap.get(element.id)!;
        if (copy.parentId && idMap.has(copy.parentId)) copy.parentId = idMap.get(copy.parentId)!;
        return copy;
      });
      copies[0]!.name = `${source.name} copy`;
      copies[0]!.frame.x += 24;
      copies[0]!.frame.y += 24;
      const lastIndex = Math.max(
        ...subtree.map((element) => draft.elements.findIndex((e) => e.id === element.id)),
      );
      draft.elements.splice(lastIndex + 1, 0, ...copies);

      const taken = new Set(
        draft.timelines.flatMap((timeline) => timeline.tracks.map((track) => track.id)),
      );
      for (const timeline of draft.timelines) {
        for (const track of timeline.tracks.filter((t) => idMap.has(t.target))) {
          const target = idMap.get(track.target)!;
          let trackId = `${target}-${track.property.toLowerCase()}`;
          for (let n = 2; taken.has(trackId); n++) {
            trackId = `${target}-${track.property.toLowerCase()}-${n}`;
          }
          taken.add(trackId);
          const copy: Track = JSON.parse(JSON.stringify(track));
          timeline.tracks.push({ ...copy, id: trackId, target });
        }
      }
    },
  };
}

/** Remove elements, everything inside any groups among them, and every track on them. */
export const deleteElements =
  (elementIds: string[]): Recipe =>
  (draft) => {
    const doomed = new Set<string>();
    for (const id of elementIds) {
      doomed.add(id);
      for (const descendant of descendantsOf(draft, id)) doomed.add(descendant.id);
    }
    draft.elements = draft.elements.filter((element) => !doomed.has(element.id));
    for (const timeline of draft.timelines) {
      timeline.tracks = timeline.tracks.filter((track) => !doomed.has(track.target));
    }
    pruneTimelines(draft);
  };

/**
 * Keep timelines valid after layers go: a hover or click timeline whose target is gone goes
 * with it, and a staggered track whose group has no layers left is removed.
 */
export function pruneTimelines(draft: Project) {
  const ids = new Set(draft.elements.map((element) => element.id));
  const hasChildren = new Set(draft.elements.flatMap((element) => element.parentId ?? []));
  draft.timelines = draft.timelines.filter(
    (timeline) =>
      timeline.trigger.type === "load" ||
      timeline.trigger.type === "pin" ||
      ids.has(timeline.trigger.target),
  );
  for (const timeline of draft.timelines) {
    timeline.tracks = timeline.tracks.filter(
      (track) => !track.stagger || hasChildren.has(track.target),
    );
  }
}

/** Remove an element (and its contents, if it's a group) and every track on them. */
export const deleteElement = (elementId: string): Recipe => deleteElements([elementId]);

export const updateElement =
  (elementId: string, update: (element: MotionElement) => void): Recipe =>
  (draft) => {
    const element = draft.elements.find((candidate) => candidate.id === elementId);
    if (element) update(element);
  };

function findTrack(draft: Project, trackId: string): Track | undefined {
  for (const timeline of draft.timelines) {
    const track = timeline.tracks.find((candidate) => candidate.id === trackId);
    if (track) return track;
  }
  return undefined;
}

/** The value an element shows for a property before any track animates it. */
export function baseValue(element: MotionElement, property: AnimatableProperty): PropertyValue {
  if (property === "contrast") return element.style.filter?.contrast ?? 1;
  if (property === "strokeWidth") return element.style.strokeWidth ?? 4;
  if (property === "borderRadius")
    return typeof element.style.borderRadius === "number" ? element.style.borderRadius : 0;
  if (property === "opacity") return element.style.opacity ?? 1;
  if (property === "backgroundColor") return element.style.backgroundColor ?? "#000000";
  // A filter starts from the layer's static value, which the track then takes over.
  if (isFilterProperty(property))
    return element.style.filter?.[property] ?? PROPERTIES[property].default;
  return PROPERTIES[property].default;
}

/** Path layers a layer can follow: the ones beside it, in its group or on the artboard. */
export function siblingPaths(project: Project, elementId: string): MotionElement[] {
  const element = project.elements.find((candidate) => candidate.id === elementId);
  if (!element) return [];
  return project.elements.filter(
    (candidate) =>
      candidate.type === "path" &&
      candidate.id !== elementId &&
      candidate.parentId === element.parentId,
  );
}

/** Change which path an along track follows, or whether the layer turns with it. */
export function setTrackPath(
  project: Project,
  trackId: string,
  path: { target: string; orient: boolean },
): Recipe | null {
  const recipe: Recipe = (draft) => {
    const found = findTrack(draft, trackId);
    if (found) found.path = path;
  };
  return ProjectSchema.safeParse(produce(project, recipe)).success ? recipe : null;
}

/**
 * Start animating a property: a track with two keys holding the current value, at the playhead
 * and half a second later, ready for the second key to be changed.
 */
export function addTrack(
  project: Project,
  elementId: string,
  property: AnimatableProperty,
  atMs: number,
  timelineId?: string | null,
): { id: string; recipe: Recipe } | null {
  const element = project.elements.find((candidate) => candidate.id === elementId);
  if (!element) return null;
  // A property is animated by one timeline at most, counting a group's staggered tracks.
  if (animatedProperties(project, elementId).has(property)) return null;
  // Following a path (schema v6) needs a path beside the layer, and the layer's own X and Y.
  const followable = siblingPaths(project, elementId);
  if (property === "along") {
    const taken = animatedProperties(project, elementId);
    if (followable.length === 0 || taken.has("x") || taken.has("y")) return null;
  }
  const id = uniqueId(project, `${elementId}-${property.toLowerCase()}`);
  const v = baseValue(element, property);
  const t = Math.max(0, Math.round(atMs));
  // Draw starts hidden and draws in: the one property whose resting value isn't where to start.
  const track: Track = {
    id,
    target: elementId,
    property,
    ...(property === "along" && { path: { target: followable[0]!.id, orient: false } }),
    keyframes:
      property === "draw" || property === "along"
        ? [
            { t, v: 0, ease: "easeInOut" },
            { t: t + 1000, v: 1 },
          ]
        : [
            { t, v },
            { t: t + 500, v },
          ],
  };
  return {
    id,
    recipe: (draft) => void timelineIn(draft, timelineId).tracks.push(track),
  };
}

/**
 * The timeline edits go into: the one with this id, else the first load timeline. A project
 * with no load timeline gets one.
 */
export function timelineIn(draft: Project, id: string | null | undefined): Timeline {
  const found =
    draft.timelines.find((timeline) => timeline.id === id) ??
    draft.timelines.find((timeline) => timeline.trigger.type === "load");
  if (found) return found;
  const taken = new Set(draft.timelines.map((timeline) => timeline.id));
  let newId = "main";
  for (let n = 2; taken.has(newId); n++) newId = `main-${n}`;
  draft.timelines.unshift({
    id: newId,
    name: "Main",
    trigger: { type: "load" },
    tracks: [],
    markers: [],
  });
  return draft.timelines[0]!;
}

export const deleteTrack =
  (trackId: string): Recipe =>
  (draft) => {
    for (const timeline of draft.timelines) {
      timeline.tracks = timeline.tracks.filter((track) => track.id !== trackId);
    }
  };

/** Add a key at a time with the track's current value there, unless one already sits there. */
export const addKeyframe =
  (trackId: string, atMs: number): Recipe =>
  (draft) => {
    const track = findTrack(draft, trackId);
    const t = Math.max(0, Math.round(atMs));
    if (!track || track.keyframes.some((key) => key.t === t)) return;
    const v = sampleTrack(track, t);
    const index = track.keyframes.findIndex((key) => key.t > t);
    const previous = track.keyframes[index === -1 ? track.keyframes.length - 1 : index - 1];
    const key = {
      t,
      v,
      ...(previous?.ease !== undefined && index !== -1 && { ease: previous.ease }),
    };
    if (index === -1) track.keyframes.push(key);
    else track.keyframes.splice(index, 0, key);
  };

/**
 * Move a key in time. It can't pass or land on a neighbour: it stops 1 ms short, so times stay
 * strictly increasing. Returns the time it actually landed on.
 */
export function clampKeyTime(track: Track, fromMs: number, toMs: number): number {
  const index = track.keyframes.findIndex((key) => key.t === fromMs);
  const previous = track.keyframes[index - 1];
  const next = track.keyframes[index + 1];
  const min = previous ? previous.t + 1 : 0;
  const max = next ? next.t - 1 : Number.POSITIVE_INFINITY;
  return Math.min(max, Math.max(min, Math.round(toMs)));
}

export const moveKeyframe =
  (trackId: string, fromMs: number, toMs: number): Recipe =>
  (draft) => {
    const track = findTrack(draft, trackId);
    const key = track?.keyframes.find((candidate) => candidate.t === fromMs);
    if (!track || !key) return;
    key.t = clampKeyTime(track, fromMs, toMs);
  };

export const updateKeyframe =
  (trackId: string, atMs: number, update: { v?: PropertyValue; ease?: Ease }): Recipe =>
  (draft) => {
    const key = findTrack(draft, trackId)?.keyframes.find((candidate) => candidate.t === atMs);
    if (!key) return;
    if (update.v !== undefined) key.v = update.v;
    if (update.ease !== undefined) {
      if (update.ease === "linear") delete key.ease;
      else key.ease = update.ease;
    }
  };

/** Delete a key. A track's last key takes the track with it. */
export const deleteKeyframe =
  (trackId: string, atMs: number): Recipe =>
  (draft) => {
    for (const timeline of draft.timelines) {
      const track = timeline.tracks.find((candidate) => candidate.id === trackId);
      if (!track) continue;
      track.keyframes = track.keyframes.filter((key) => key.t !== atMs);
      if (track.keyframes.length === 0)
        timeline.tracks = timeline.tracks.filter((t) => t.id !== trackId);
    }
  };

/** A blank project: an empty 1440 × 900 artboard with one timeline. */
export function blankProject(): Project {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name: "Untitled animation", width: 1440, height: 900 },
    elements: [],
    timelines: [{ id: "main", name: "Main", trigger: { type: "load" }, tracks: [], markers: [] }],
  };
}

/* ── Several keys at once (Phase 4) ─────────────────────────────────────────── */

export type KeyRef = { trackId: string; t: number };

const tracksById = (project: Project) =>
  new Map(
    project.timelines.flatMap((timeline) => timeline.tracks).map((track) => [track.id, track]),
  );

/**
 * The delta (ms) that moves every selected key as far toward `deltaMs` as possible without a key
 * crossing or landing on an unselected neighbour, or going below 0. Selected keys on one track
 * move together, so they keep their order.
 */
export function clampKeysDelta(project: Project, keys: KeyRef[], deltaMs: number): number {
  const byId = tracksById(project);
  let min = Number.NEGATIVE_INFINITY;
  let max = Number.POSITIVE_INFINITY;
  const selected = new Map<string, Set<number>>();
  for (const key of keys) {
    const set = selected.get(key.trackId) ?? new Set<number>();
    set.add(key.t);
    selected.set(key.trackId, set);
  }
  for (const [trackId, times] of selected) {
    const track = byId.get(trackId);
    if (!track) continue;
    track.keyframes.forEach((key, i) => {
      if (!times.has(key.t)) return;
      const previous = track.keyframes[i - 1];
      const next = track.keyframes[i + 1];
      min = Math.max(min, previous && !times.has(previous.t) ? previous.t + 1 - key.t : -key.t);
      if (next && !times.has(next.t)) max = Math.min(max, next.t - 1 - key.t);
    });
  }
  return Math.round(Math.min(max, Math.max(min, deltaMs)));
}

/** Move keys by a delta already clamped with clampKeysDelta. */
export const moveKeyframes =
  (keys: KeyRef[], deltaMs: number): Recipe =>
  (draft) => {
    if (deltaMs === 0) return;
    const byId = tracksById(draft);
    // Find every key before moving any: a moved key may land on another selected key's old time.
    const found = keys
      .map((key) => byId.get(key.trackId)?.keyframes.find((candidate) => candidate.t === key.t))
      .filter((key) => key !== undefined);
    for (const key of found) key.t += deltaMs;
    for (const track of byId.values()) track.keyframes.sort((a, b) => a.t - b.t);
  };

/** Delete keys; a track left with none is deleted too. */
export const deleteKeyframes =
  (keys: KeyRef[]): Recipe =>
  (draft) => {
    for (const timeline of draft.timelines) {
      for (const track of timeline.tracks) {
        const doomed = new Set(keys.filter((key) => key.trackId === track.id).map((key) => key.t));
        if (doomed.size > 0) track.keyframes = track.keyframes.filter((key) => !doomed.has(key.t));
      }
      timeline.tracks = timeline.tracks.filter((track) => track.keyframes.length > 0);
    }
  };

/** Set one ease on every selected key that starts a segment (a track's last key has none). */
export const setKeysEase =
  (keys: KeyRef[], ease: Ease): Recipe =>
  (draft) => {
    const byId = tracksById(draft);
    for (const key of keys) {
      const track = byId.get(key.trackId);
      const index = track?.keyframes.findIndex((candidate) => candidate.t === key.t) ?? -1;
      if (!track || index === -1 || index === track.keyframes.length - 1) continue;
      const found = track.keyframes[index]!;
      if (ease === "linear") delete found.ease;
      else found.ease = ease;
    }
  };

/** Copied keys, relative to the earliest one, grouped by property. Independent of any element. */
export type KeyClipboard = {
  property: AnimatableProperty;
  keys: { offset: number; v: PropertyValue; ease?: Ease }[];
}[];

export function copyKeys(project: Project, keys: KeyRef[]): KeyClipboard | null {
  const byId = tracksById(project);
  const found = keys
    .map((key) => ({
      track: byId.get(key.trackId),
      key: byId.get(key.trackId)?.keyframes.find((k) => k.t === key.t),
    }))
    .filter((entry): entry is { track: Track; key: Track["keyframes"][number] } =>
      Boolean(entry.track && entry.key),
    );
  if (found.length === 0) return null;
  const start = Math.min(...found.map((entry) => entry.key.t));
  const groups = new Map<AnimatableProperty, KeyClipboard[number]>();
  for (const { track, key } of found) {
    const group = groups.get(track.property) ?? { property: track.property, keys: [] };
    group.keys.push({
      offset: key.t - start,
      v: key.v,
      ...(key.ease !== undefined && { ease: key.ease }),
    });
    groups.set(track.property, group);
  }
  for (const group of groups.values()) group.keys.sort((a, b) => a.offset - b.offset);
  return [...groups.values()];
}

/**
 * Paste copied keys onto an element, starting at a time. Each property lands on the element's
 * track for it (created if missing). A pasted key replaces one already at the same time.
 * Colour keys only paste onto colour properties, numbers onto numbers.
 */
export function pasteKeys(
  project: Project,
  elementId: string,
  clipboard: KeyClipboard,
  atMs: number,
  timelineId?: string | null,
): { pasted: KeyRef[]; recipe: Recipe } | null {
  if (!project.elements.some((element) => element.id === elementId)) return null;
  const target =
    project.timelines.find((timeline) => timeline.id === timelineId) ??
    project.timelines.find((timeline) => timeline.trigger.type === "load");
  const start = Math.max(0, Math.round(atMs));
  const pasted: KeyRef[] = [];
  const plan: {
    trackId: string;
    property: AnimatableProperty;
    create: boolean;
    keys: KeyClipboard[number]["keys"];
  }[] = [];
  const taken = new Set(
    project.timelines.flatMap((timeline) => timeline.tracks.map((track) => track.id)),
  );
  for (const group of clipboard) {
    const kind = PROPERTIES[group.property].kind;
    if (group.keys.some((key) => (typeof key.v === "string") !== (kind === "color"))) continue;
    const existing = target?.tracks.find(
      (track) => track.target === elementId && track.property === group.property,
    );
    // A property another timeline (or a group's stagger) animates can't take these keys.
    if (!existing && animatedProperties(project, elementId).has(group.property)) continue;
    let trackId = existing?.id;
    if (!trackId) {
      trackId = `${elementId}-${group.property.toLowerCase()}`;
      for (let n = 2; taken.has(trackId); n++)
        trackId = `${elementId}-${group.property.toLowerCase()}-${n}`;
      taken.add(trackId);
    }
    plan.push({ trackId, property: group.property, create: !existing, keys: group.keys });
    for (const key of group.keys) pasted.push({ trackId, t: start + key.offset });
  }
  if (plan.length === 0) return null;
  return {
    pasted,
    recipe: (draft) => {
      const timeline = timelineIn(draft, target?.id ?? timelineId);
      for (const entry of plan) {
        let track = timeline.tracks.find((t) => t.id === entry.trackId);
        if (!track) {
          track = { id: entry.trackId, target: elementId, property: entry.property, keyframes: [] };
          timeline.tracks.push(track);
        }
        for (const key of entry.keys) {
          const t = start + key.offset;
          track.keyframes = track.keyframes.filter((existing) => existing.t !== t);
          track.keyframes.push({ t, v: key.v, ...(key.ease !== undefined && { ease: key.ease }) });
        }
        track.keyframes.sort((a, b) => a.t - b.t);
      }
    },
  };
}

/* ── Markers (schema v2) ─────────────────────────────────────────────────── */

export function addMarker(
  project: Project,
  atMs: number,
  timelineId?: string | null,
): { id: string; recipe: Recipe } {
  const taken = new Set(project.timelines.flatMap((timeline) => timeline.markers.map((m) => m.id)));
  let n = 1;
  while (taken.has(`marker-${n}`)) n++;
  const id = `marker-${n}`;
  const t = Math.max(0, Math.round(atMs));
  return {
    id,
    recipe: (draft) => {
      const timeline = timelineIn(draft, timelineId);
      timeline.markers.push({ id, t, label: `Marker ${n}` });
      timeline.markers.sort((a, b) => a.t - b.t);
    },
  };
}

const findMarker = (draft: Project, id: string) =>
  draft.timelines.flatMap((timeline) => timeline.markers).find((marker) => marker.id === id);

export const moveMarker =
  (id: string, toMs: number): Recipe =>
  (draft) => {
    const marker = findMarker(draft, id);
    if (!marker) return;
    marker.t = Math.max(0, Math.round(toMs));
    for (const timeline of draft.timelines) timeline.markers.sort((a, b) => a.t - b.t);
  };

export const renameMarker =
  (id: string, label: string): Recipe =>
  (draft) => {
    const marker = findMarker(draft, id);
    const trimmed = label.trim().slice(0, 40);
    if (marker && trimmed) marker.label = trimmed;
  };

export const deleteMarker =
  (id: string): Recipe =>
  (draft) => {
    for (const timeline of draft.timelines) {
      timeline.markers = timeline.markers.filter((marker) => marker.id !== id);
    }
  };

/* ── Triggers, stagger and springs (schema v4) ───────────────────────────── */

/**
 * A new hover, click, scroll or in-view timeline on a layer, empty and ready for tracks. Named after its trigger
 * and the layer, e.g. "Hover Plan card".
 */
export function addInteraction(
  project: Project,
  type: "hover" | "click" | "scroll" | "view" | "pin",
  targetId: string,
): { id: string; recipe: Recipe } | null {
  if (type === "pin") {
    // A pin has no layer: the whole animation pins.
    const taken = new Set(project.timelines.map((timeline) => timeline.id));
    let id = "pinned-scroll";
    for (let n = 2; taken.has(id); n++) id = `pinned-scroll-${n}`;
    return {
      id,
      recipe: (draft) => {
        timelineIn(draft, null);
        draft.timelines.push({
          id,
          name: "Pinned scroll",
          trigger: { type: "pin", length: 2 },
          tracks: [],
          markers: [],
        });
      },
    };
  }
  const target = project.elements.find((element) => element.id === targetId);
  if (!target) return null;
  const taken = new Set(project.timelines.map((timeline) => timeline.id));
  let id = `${type}-${targetId}`;
  for (let n = 2; taken.has(id); n++) id = `${type}-${targetId}-${n}`;
  const trigger: Trigger =
    type === "click"
      ? { type, target: targetId, action: "toggle" }
      : type === "scroll"
        ? { type, target: targetId, start: [0, 1], end: [1, 0] }
        : type === "view"
          ? { type, target: targetId, inset: 0.2, once: false }
          : { type, target: targetId };
  const verb = { hover: "Hover", click: "Click", scroll: "Scroll", view: "In view" }[type];
  const name = `${verb} ${target.name}`;
  return {
    id,
    recipe: (draft) => {
      // Make sure the page's own animation stays first, as the load timeline.
      timelineIn(draft, null);
      draft.timelines.push({ id, name, trigger, tracks: [], markers: [] });
    },
  };
}

export const setTrigger =
  (timelineId: string, trigger: Trigger): Recipe =>
  (draft) => {
    const timeline = draft.timelines.find((candidate) => candidate.id === timelineId);
    if (timeline && timeline.trigger.type !== "load" && trigger.type !== "load") {
      timeline.trigger = trigger;
    }
  };

export const renameTimeline =
  (timelineId: string, name: string): Recipe =>
  (draft) => {
    const timeline = draft.timelines.find((candidate) => candidate.id === timelineId);
    if (timeline && name.trim()) timeline.name = name.trim();
  };

/** Remove a hover or click timeline and every track in it. The load timeline stays. */
export const deleteTimeline =
  (timelineId: string): Recipe =>
  (draft) => {
    draft.timelines = draft.timelines.filter(
      (timeline) => timeline.id !== timelineId || timeline.trigger.type === "load",
    );
  };

/**
 * Stagger a group's track over its layers, or stop staggering it (`stagger` undefined). Refused
 * (null) when a layer in the group already animates that property itself.
 */
export function setTrackStagger(
  project: Project,
  trackId: string,
  stagger: Stagger | undefined,
): Recipe | null {
  const track = project.timelines.flatMap((t) => t.tracks).find((t) => t.id === trackId);
  const group = project.elements.find((element) => element.id === track?.target);
  if (!track) return null;
  // A text's track splits it into letters or words (schema v6). Whether that's allowed depends
  // on the property and on the text's other tracks, so try it on a draft against the schema.
  if (group?.type === "text") {
    const recipe: Recipe = (draft) => {
      const found = findTrack(draft, trackId);
      if (!found) return;
      if (stagger) found.stagger = stagger;
      else delete found.stagger;
    };
    if (stagger && !ProjectSchema.safeParse(produce(project, recipe)).success) return null;
    return recipe;
  }
  if (group?.type !== "group") return null;
  if (stagger && !track.stagger) {
    const children = project.elements.filter((element) => element.parentId === group.id);
    if (children.length === 0) return null;
    const clash = project.timelines
      .flatMap((t) => t.tracks)
      .some(
        (other) =>
          other.property === track.property && children.some((child) => child.id === other.target),
      );
    if (clash) return null;
  }
  return (draft) => {
    const found = findTrack(draft, trackId);
    if (!found) return;
    if (stagger) found.stagger = stagger;
    else delete found.stagger;
  };
}

/**
 * Move the key after a spring segment so the segment lasts exactly as long as the spring takes
 * to settle, without passing the key after it. Returns the time it landed on, or null.
 */
export function fitSpringSegment(
  project: Project,
  trackId: string,
  keyT: number,
): { landed: number; recipe: Recipe } | null {
  const track = project.timelines.flatMap((t) => t.tracks).find((t) => t.id === trackId);
  const index = track?.keyframes.findIndex((key) => key.t === keyT) ?? -1;
  const key = track?.keyframes[index];
  const next = track?.keyframes[index + 1];
  if (!track || !key || !next || !isSpring(key.ease)) return null;
  const landed = clampKeyTime(track, next.t, keyT + springSettleTime(key.ease));
  return { landed, recipe: moveKeyframe(trackId, next.t, landed) };
}

/**
 * Morph a path to a new shape at a time (Phase 7 extras). With no shape track yet, one starts
 * in `timelineId`: the current outline at `atMs`, the new shape 800 ms later. Otherwise the new
 * shape becomes a key at `atMs` in the existing track, which must be in `timelineId`. Every key
 * is replaced by its resampled outline (`morph`), so they all share one template.
 */
export function morphTo(
  project: Project,
  elementId: string,
  timelineId: string | null,
  atMs: number,
  morph: (existing: string[]) => { existing: string[]; target: string },
): { trackId: string; t: number; recipe: Recipe } | { error: string } {
  const element = project.elements.find((candidate) => candidate.id === elementId);
  if (element?.type !== "path") return { error: "Only a path can morph." };
  const owner = project.timelines.find((timeline) =>
    timeline.tracks.some((track) => track.target === elementId && track.property === "shape"),
  );
  const target = project.timelines.find((timeline) => timeline.id === timelineId);
  if (owner && owner.id !== target?.id) {
    return {
      error: `${element.name}'s shape plays in ${owner.name}. Switch to it to add a shape.`,
    };
  }
  const t = Math.max(0, Math.round(atMs));
  const track = owner?.tracks.find(
    (candidate) => candidate.target === elementId && candidate.property === "shape",
  );
  if (!track) {
    const shapes = morph([element.d]);
    const id = uniqueId(project, `${elementId}-shape`);
    return {
      trackId: id,
      t: t + 800,
      recipe: (draft) =>
        void timelineIn(draft, timelineId).tracks.push({
          id,
          target: elementId,
          property: "shape",
          keyframes: [
            { t, v: shapes.existing[0]!, ease: "easeInOut" },
            { t: t + 800, v: shapes.target },
          ],
        }),
    };
  }
  const shapes = morph(track.keyframes.map((key) => String(key.v)));
  return {
    trackId: track.id,
    t,
    recipe: (draft) => {
      const found = findTrack(draft, track.id);
      if (!found) return;
      found.keyframes.forEach((key, i) => void (key.v = shapes.existing[i]!));
      const at = found.keyframes.find((key) => key.t === t);
      if (at) at.v = shapes.target;
      else {
        found.keyframes.push({ t, v: shapes.target });
        found.keyframes.sort((a, b) => a.t - b.t);
      }
    },
  };
}
