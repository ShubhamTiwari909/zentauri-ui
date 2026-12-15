import { canonicalJson, SCHEMA_VERSION } from "@motion-studio/core";

/**
 * The projects a session is working on. A draft is kept as plain JSON, not as a parsed Project,
 * so it can be invalid between edits: the model adds a track before the element it targets, or
 * gets a value wrong, and validate_project tells it what to fix. Every edit here only reshapes
 * JSON and checks the ids it needs to find things; the schema judges the rest.
 */

export type Json = Record<string, unknown>;
export type DraftTrack = Json & { id: string; keyframes: Json[] };
export type DraftTimeline = Json & { id: string; tracks: DraftTrack[] };
export type Draft = Json & {
  schemaVersion: number;
  project: Json;
  elements: (Json & { id: string })[];
  timelines: DraftTimeline[];
};

export class EditError extends Error {
  override name = "EditError";
}

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const clone = <T>(value: T): T => structuredClone(value);

/** Turn any loaded JSON into the draft shape the edits expect, keeping everything else as is. */
export function toDraft(doc: unknown): Draft {
  if (!isObject(doc)) throw new EditError("A project must be a JSON object.");
  const draft = clone(doc) as Draft;
  if (!Array.isArray(draft.elements)) draft.elements = [];
  if (!Array.isArray(draft.timelines)) draft.timelines = [];
  for (const timeline of draft.timelines) {
    if (isObject(timeline) && !Array.isArray(timeline.tracks)) timeline.tracks = [];
  }
  return draft;
}

export function newDraft(name: string, width: number, height: number): Draft {
  return {
    schemaVersion: SCHEMA_VERSION,
    project: { name, width, height },
    elements: [],
    timelines: [],
  };
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^(?=[0-9])/, "p-") || "project";

type Entry = { draft: Draft; revision: number; file?: string; fileDigest?: string };

/** The session's open projects, by a project id the tools pass around. */
export class Workspace {
  private readonly projects = new Map<string, Entry>();

  /** Open a draft under a fresh id made from `name`, and return the id. */
  open(draft: Draft, name: string, file?: string, fileDigest?: string): string {
    const base = slugify(name);
    let id = base;
    for (let n = 2; this.projects.has(id); n++) id = `${base}-${n}`;
    this.projects.set(id, {
      draft,
      revision: 0,
      ...(fileDigest && { fileDigest }),
      ...(file !== undefined && { file }),
    });
    return id;
  }

  get(id: string): Entry {
    const entry = this.projects.get(id);
    if (!entry) {
      const open = [...this.projects.keys()];
      throw new EditError(
        `No open project "${id}". ${open.length ? `Open projects: ${open.join(", ")}.` : "None is open: create_project, get_sample with open, or open_project_file first."}`,
      );
    }
    return entry;
  }

  replace(id: string, draft: Draft) {
    const entry = this.get(id);
    if (canonicalJson(entry.draft) === canonicalJson(draft)) return;
    entry.draft = draft;
    entry.revision++;
  }

  setFile(id: string, file: string, fileDigest: string) {
    Object.assign(this.get(id), { file, fileDigest });
  }

  close(id: string): boolean {
    return this.projects.delete(id);
  }

  list() {
    return [...this.projects].map(([id, { draft, file }]) => ({
      projectId: id,
      name: isObject(draft.project) ? draft.project.name : undefined,
      elements: draft.elements.length,
      timelines: draft.timelines.length,
      ...(file !== undefined && { file }),
    }));
  }
}

/* ---------------------------------------------------------------- lookups */

function requireId(value: Json, what: string): string {
  if (typeof value.id !== "string" || value.id === "")
    throw new EditError(`The ${what} needs an "id".`);
  return value.id;
}

function findElement(draft: Draft, id: string) {
  const index = draft.elements.findIndex((element) => element.id === id);
  if (index < 0) {
    throw new EditError(
      `No element "${id}". Elements: ${draft.elements.map((e) => e.id).join(", ") || "none"}.`,
    );
  }
  return index;
}

function findTimeline(draft: Draft, id: string): DraftTimeline {
  const timeline = draft.timelines.find((t) => t.id === id);
  if (!timeline) {
    throw new EditError(
      `No timeline "${id}". Timelines: ${draft.timelines.map((t) => t.id).join(", ") || "none"}.`,
    );
  }
  return timeline;
}

function findTrack(draft: Draft, timelineId: string, trackId: string): DraftTrack {
  const timeline = findTimeline(draft, timelineId);
  const track = timeline.tracks.find((t) => t.id === trackId);
  if (!track) {
    throw new EditError(
      `No track "${trackId}" in timeline "${timelineId}". Tracks: ${timeline.tracks.map((t) => t.id).join(", ") || "none"}.`,
    );
  }
  return track;
}

/* ---------------------------------------------------------------- merging */

/**
 * Apply `changes` to `target`: a field set to null is removed, objects named in `deep` merge
 * field by field (with the same null rule), and every other value replaces the field.
 */
function applyChanges(target: Json, changes: Json, deep: readonly string[] = []) {
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) {
      delete target[key];
    } else if (deep.includes(key) && isObject(value) && isObject(target[key])) {
      applyChanges(target[key] as Json, value);
    } else {
      target[key] = clone(value);
    }
  }
}

/* ---------------------------------------------------------------- elements */

export function addElement(draft: Draft, element: Json, index?: number): string {
  const id = requireId(element, "element");
  if (draft.elements.some((e) => e.id === id)) {
    throw new EditError(`An element "${id}" already exists; pick another id or update it.`);
  }
  const at = index === undefined ? draft.elements.length : clampIndex(index, draft.elements.length);
  draft.elements.splice(at, 0, clone(element) as Json & { id: string });
  return `Added element "${id}" at stack position ${at} of ${draft.elements.length - 1} (0 is the bottom).`;
}

const clampIndex = (index: number, length: number) =>
  Math.max(0, Math.min(length, index < 0 ? length + 1 + index : index));

/** Point every reference to element `from` at `to`. */
function renameElementRefs(draft: Draft, from: string, to: string) {
  for (const element of draft.elements) if (element.parentId === from) element.parentId = to;
  for (const timeline of draft.timelines) {
    if (isObject(timeline.trigger) && timeline.trigger.target === from)
      timeline.trigger.target = to;
    for (const track of timeline.tracks) {
      if (track.target === from) track.target = to;
      if (isObject(track.path) && track.path.target === from) track.path.target = to;
    }
  }
}

export function updateElement(draft: Draft, id: string, changes: Json, index?: number): string {
  const at = findElement(draft, id);
  const element = draft.elements[at]!;
  const notes: string[] = [];
  const newId = changes.id;
  if (newId !== undefined && newId !== id) {
    if (typeof newId !== "string" || newId === "") throw new EditError(`"id" must be a string.`);
    if (draft.elements.some((e) => e.id === newId)) {
      throw new EditError(`An element "${newId}" already exists.`);
    }
    renameElementRefs(draft, id, newId);
    notes.push(`renamed "${id}" to "${newId}" everywhere it's referred to`);
  }
  applyChanges(element, changes, ["frame", "style"]);
  if (index !== undefined) {
    draft.elements.splice(at, 1);
    const to = clampIndex(index, draft.elements.length);
    draft.elements.splice(to, 0, element);
    notes.push(`moved to stack position ${to}`);
  }
  return `Updated element "${element.id}"${notes.length ? `: ${notes.join("; ")}` : ""}.`;
}

/**
 * Remove an element with everything that can't exist without it: the layers inside it, the
 * tracks that animate any of them or follow them, and the timelines they trigger.
 */
export function removeElement(draft: Draft, id: string): string {
  findElement(draft, id);
  const removed = new Set([id]);
  for (let grew = true; grew;) {
    grew = false;
    for (const element of draft.elements) {
      if (
        typeof element.parentId === "string" &&
        removed.has(element.parentId) &&
        !removed.has(element.id)
      ) {
        removed.add(element.id);
        grew = true;
      }
    }
  }
  draft.elements = draft.elements.filter((element) => !removed.has(element.id));

  const timelinesRemoved: string[] = [];
  const tracksRemoved: string[] = [];
  draft.timelines = draft.timelines.filter((timeline) => {
    if (isObject(timeline.trigger) && removed.has(timeline.trigger.target as string)) {
      timelinesRemoved.push(timeline.id);
      return false;
    }
    timeline.tracks = timeline.tracks.filter((track) => {
      const gone =
        removed.has(track.target as string) ||
        (isObject(track.path) && removed.has(track.path.target as string));
      if (gone) tracksRemoved.push(`${timeline.id}/${track.id}`);
      return !gone;
    });
    return true;
  });

  const parts = [
    `Removed element${removed.size > 1 ? "s" : ""} ${[...removed].map((e) => `"${e}"`).join(", ")}`,
  ];
  if (tracksRemoved.length) parts.push(`tracks ${tracksRemoved.join(", ")}`);
  if (timelinesRemoved.length)
    parts.push(`timelines ${timelinesRemoved.join(", ")} (triggered by them)`);
  return `${parts.join("; ")}.`;
}

/* ---------------------------------------------------------------- timelines */

export function addTimeline(draft: Draft, timeline: Json): string {
  const id = requireId(timeline, "timeline");
  if (draft.timelines.some((t) => t.id === id)) {
    throw new EditError(`A timeline "${id}" already exists; pick another id or update it.`);
  }
  const added = clone(timeline) as DraftTimeline;
  if (!Array.isArray(added.tracks)) added.tracks = [];
  if (added.markers === undefined) added.markers = [];
  draft.timelines.push(added);
  return `Added timeline "${id}" with ${added.tracks.length} track${added.tracks.length === 1 ? "" : "s"}.`;
}

export function updateTimeline(draft: Draft, id: string, changes: Json): string {
  const timeline = findTimeline(draft, id);
  if (changes.id !== undefined && changes.id !== id) {
    if (draft.timelines.some((t) => t.id === changes.id)) {
      throw new EditError(`A timeline "${String(changes.id)}" already exists.`);
    }
  }
  if ("tracks" in changes && !Array.isArray(changes.tracks)) {
    throw new EditError(
      `"tracks" must be a list; use add_track, update_track and remove_track to edit one.`,
    );
  }
  applyChanges(timeline, changes);
  return `Updated timeline "${timeline.id}".`;
}

export function removeTimeline(draft: Draft, id: string): string {
  findTimeline(draft, id);
  draft.timelines = draft.timelines.filter((t) => t.id !== id);
  return `Removed timeline "${id}".`;
}

/* ---------------------------------------------------------------- tracks */

export function addTrack(draft: Draft, timelineId: string, track: Json): string {
  const timeline = findTimeline(draft, timelineId);
  const id = requireId(track, "track");
  if (timeline.tracks.some((t) => t.id === id)) {
    throw new EditError(`Timeline "${timelineId}" already has a track "${id}".`);
  }
  const added = clone(track) as DraftTrack;
  if (!Array.isArray(added.keyframes)) added.keyframes = [];
  timeline.tracks.push(added);
  return `Added track "${id}" to timeline "${timelineId}".`;
}

export function updateTrack(
  draft: Draft,
  timelineId: string,
  trackId: string,
  changes: Json,
): string {
  const track = findTrack(draft, timelineId, trackId);
  const timeline = findTimeline(draft, timelineId);
  if (changes.id !== undefined && changes.id !== trackId) {
    if (timeline.tracks.some((t) => t.id === changes.id)) {
      throw new EditError(`Timeline "${timelineId}" already has a track "${String(changes.id)}".`);
    }
  }
  applyChanges(track, changes);
  return `Updated track "${track.id}" in timeline "${timelineId}".`;
}

export function removeTrack(draft: Draft, timelineId: string, trackId: string): string {
  findTrack(draft, timelineId, trackId);
  const timeline = findTimeline(draft, timelineId);
  timeline.tracks = timeline.tracks.filter((t) => t.id !== trackId);
  return `Removed track "${trackId}" from timeline "${timelineId}".`;
}

/* ---------------------------------------------------------------- keyframes */

/** Add a key at its time, or replace the key already there; keys stay in time order. */
export function setKeyframe(
  draft: Draft,
  timelineId: string,
  trackId: string,
  keyframe: Json,
): string {
  const track = findTrack(draft, timelineId, trackId);
  if (typeof keyframe.t !== "number") throw new EditError(`A keyframe needs a time "t" in ms.`);
  const t = keyframe.t;
  const existing = track.keyframes.findIndex((k) => k.t === t);
  if (existing >= 0) track.keyframes[existing] = clone(keyframe);
  else {
    track.keyframes.push(clone(keyframe));
    track.keyframes.sort((a, b) => Number(a.t) - Number(b.t));
  }
  return `${existing >= 0 ? "Replaced" : "Added"} the key at ${t} ms on track "${trackId}" (${track.keyframes.length} keys).`;
}

export function removeKeyframe(
  draft: Draft,
  timelineId: string,
  trackId: string,
  t: number,
): string {
  const track = findTrack(draft, timelineId, trackId);
  const before = track.keyframes.length;
  track.keyframes = track.keyframes.filter((k) => k.t !== t);
  if (track.keyframes.length === before) {
    throw new EditError(
      `Track "${trackId}" has no key at ${t} ms. Keys at: ${track.keyframes.map((k) => String(k.t)).join(", ") || "none"} ms.`,
    );
  }
  return `Removed the key at ${t} ms from track "${trackId}" (${track.keyframes.length} left).`;
}
