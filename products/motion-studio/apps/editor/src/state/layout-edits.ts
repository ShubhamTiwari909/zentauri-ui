import { childrenOf, ProjectSchema, type MotionElement, type Project } from "@motion-studio/core";
import { produce } from "immer";
import { pruneTimelines, uniqueId } from "./edits";

/**
 * Canvas and layer edits (Phase 5): moving, stacking order, groups, alignment. Frames inside a
 * group are relative to it; these edits keep that true.
 */
type Recipe = (draft: Project) => void;

const byId = (project: Project) =>
  new Map(project.elements.map((element) => [element.id, element]));

/** Move elements by a delta in their parents' coordinates, rounded to whole pixels. */
export const moveElements =
  (moves: { id: string; dx: number; dy: number }[]): Recipe =>
  (draft) => {
    const elements = byId(draft);
    for (const move of moves) {
      const element = elements.get(move.id);
      if (!element) continue;
      element.frame.x = Math.round(element.frame.x + move.dx);
      element.frame.y = Math.round(element.frame.y + move.dy);
    }
  };

/** Replace an element's frame (resize and rotate drags). Width and height stay at least 1. */
export const setFrame =
  (id: string, frame: Partial<MotionElement["frame"]>): Recipe =>
  (draft) => {
    const element = byId(draft).get(id);
    if (!element) return;
    const next = { ...element.frame, ...frame };
    element.frame.x = Math.round(next.x);
    element.frame.y = Math.round(next.y);
    element.frame.width = Math.max(1, Math.round(next.width));
    element.frame.height = Math.max(1, Math.round(next.height));
    const rotation =
      next.rotation === undefined ? 0 : ((((next.rotation + 180) % 360) + 360) % 360) - 180;
    if (Math.abs(rotation) < 0.05) delete element.frame.rotation;
    else element.frame.rotation = Math.round(rotation * 10) / 10;
  };

/* ── Stacking order ─────────────────────────────────────────────────────── */

export type OrderMove = "forward" | "backward" | "front" | "back";

/**
 * Move elements up or down among their siblings (array order is stacking order: later draws on
 * top). Elements keep their relative order; moves stop at the ends.
 */
export const reorder =
  (ids: string[], move: OrderMove): Recipe =>
  (draft) => {
    const chosen = new Set(ids);
    const parents = new Set(draft.elements.filter((e) => chosen.has(e.id)).map((e) => e.parentId));
    for (const parentId of parents) {
      const siblings = draft.elements.filter((element) => element.parentId === parentId);
      const order = siblings.map((element) => element.id);
      const picked = order.filter((id) => chosen.has(id));
      let next: string[];
      if (move === "front") next = [...order.filter((id) => !chosen.has(id)), ...picked];
      else if (move === "back") next = [...picked, ...order.filter((id) => !chosen.has(id))];
      else {
        next = [...order];
        const step = move === "forward" ? 1 : -1;
        const sequence = step === 1 ? [...picked].reverse() : picked;
        for (const id of sequence) {
          const at = next.indexOf(id);
          const to = at + step;
          if (to < 0 || to >= next.length || chosen.has(next[to]!)) continue;
          [next[at], next[to]] = [next[to]!, next[at]!];
        }
      }
      writeSiblingOrder(draft, parentId, next);
    }
  };

/** Place one element at an index among its siblings (layer-list drag). */
export const moveToIndex =
  (id: string, index: number): Recipe =>
  (draft) => {
    const element = byId(draft).get(id);
    if (!element) return;
    const order = draft.elements.filter((e) => e.parentId === element.parentId).map((e) => e.id);
    const without = order.filter((candidate) => candidate !== id);
    without.splice(Math.max(0, Math.min(index, without.length)), 0, id);
    writeSiblingOrder(draft, element.parentId, without);
  };

/** Rewrite the elements array so one parent's children appear in `order`, others untouched. */
function writeSiblingOrder(draft: Project, parentId: string | undefined, order: string[]) {
  const elements = byId(draft);
  const slots = draft.elements
    .map((element, index) => (element.parentId === parentId ? index : -1))
    .filter((index) => index !== -1);
  const reordered = order.map((id) => elements.get(id)!);
  const result = [...draft.elements];
  slots.forEach((slot, i) => {
    result[slot] = reordered[i]!;
  });
  draft.elements = result;
}

/* ── Groups ─────────────────────────────────────────────────────────────── */

/** Bounding box of frames in one parent's coordinates (static rotation ignored). */
export function boundsOf(elements: MotionElement[]) {
  const left = Math.min(...elements.map((e) => e.frame.x));
  const top = Math.min(...elements.map((e) => e.frame.y));
  const right = Math.max(...elements.map((e) => e.frame.x + e.frame.width));
  const bottom = Math.max(...elements.map((e) => e.frame.y + e.frame.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * Wrap elements that share a parent in a new group sized to their bounds. Their frames become
 * relative to the group; their tracks (offsets from their frames) are unchanged. The group takes
 * the stacking place of the topmost one.
 */
export function groupElements(
  project: Project,
  ids: string[],
): { id: string; recipe: Recipe } | { error: string } {
  const elements = project.elements.filter((element) => ids.includes(element.id));
  if (elements.length < 2) return { error: "Select two or more layers to group them." };
  const parentId = elements[0]!.parentId;
  if (elements.some((element) => element.parentId !== parentId)) {
    return { error: "Only layers inside the same group can be grouped together." };
  }
  const id = uniqueId(project, "group");
  const box = boundsOf(elements);
  const count = id.split("-").at(-1);
  return {
    id,
    recipe: (draft) => {
      const chosen = new Set(ids);
      const topmost = Math.max(...draft.elements.map((e, i) => (chosen.has(e.id) ? i : -1)));
      const group: MotionElement = {
        id,
        type: "group",
        name: `Group ${count}`,
        frame: { ...box },
        style: {},
        ...(parentId !== undefined && { parentId }),
      };
      for (const element of draft.elements) {
        if (!chosen.has(element.id)) continue;
        element.parentId = id;
        element.frame.x -= box.x;
        element.frame.y -= box.y;
      }
      // The group takes the topmost member's stacking place; members follow it, in order.
      const members = draft.elements.filter((element) => chosen.has(element.id));
      const rest = draft.elements.filter((element) => !chosen.has(element.id));
      const at = draft.elements.slice(0, topmost).filter((e) => !chosen.has(e.id)).length;
      rest.splice(at, 0, group, ...members);
      draft.elements = rest;
    },
  };
}

/**
 * Dissolve a group: its children move up to the group's parent at the group's place, with their
 * frames converted back. The group's own rotation and tracks go with it (undo restores them).
 */
export const ungroup =
  (groupId: string): Recipe =>
  (draft) => {
    const group = byId(draft).get(groupId);
    if (!group || group.type !== "group") return;
    for (const child of childrenOf(draft, groupId)) {
      child.frame.x += group.frame.x;
      child.frame.y += group.frame.y;
      if (group.parentId === undefined) delete child.parentId;
      else child.parentId = group.parentId;
    }
    draft.elements = draft.elements.filter((element) => element.id !== groupId);
    for (const timeline of draft.timelines) {
      timeline.tracks = timeline.tracks.filter((track) => track.target !== groupId);
    }
    // A hover or click on the group can't outlive it.
    pruneTimelines(draft);
  };

/** Where a parent's frame starts on the artboard: its offsets summed up its groups. */
function originOf(project: Project, parentId: string | undefined) {
  const elements = byId(project);
  let x = 0;
  let y = 0;
  for (let id = parentId; id !== undefined; id = elements.get(id)?.parentId) {
    const parent = elements.get(id);
    if (!parent) break;
    x += parent.frame.x;
    y += parent.frame.y;
  }
  return { x, y };
}

/** Is `id` the group `ancestor`, or inside it at any depth? */
function isWithin(project: Project, id: string | undefined, ancestor: string) {
  const elements = byId(project);
  for (let at = id; at !== undefined; at = elements.get(at)?.parentId) {
    if (at === ancestor) return true;
  }
  return false;
}

/**
 * Move layers into a group, or out to the artboard (`groupId` undefined). They keep their place
 * on the artboard: frames are converted to the new parent's coordinates (static rotation of the
 * groups is ignored, as when grouping). They land on top of their new siblings, in their order.
 * Refused, with the reason, when the project would no longer be valid: a group into itself, or
 * a layer that follows a path leaving that path's group.
 */
export function moveIntoGroup(
  project: Project,
  ids: string[],
  groupId: string | undefined,
): { recipe: Recipe } | { error: string } {
  const elements = byId(project);
  const target = groupId === undefined ? undefined : elements.get(groupId);
  if (groupId !== undefined && target?.type !== "group") {
    return { error: "Layers can only go inside a group." };
  }
  const moving = ids.filter((id) => elements.get(id)?.parentId !== groupId);
  if (moving.length === 0) return { error: "Those layers are already in that group." };
  if (groupId !== undefined && moving.some((id) => isWithin(project, groupId, id))) {
    return { error: "A group can't go inside itself." };
  }
  const to = originOf(project, groupId);
  const recipe: Recipe = (draft) => {
    const chosen = new Set(moving);
    for (const element of draft.elements) {
      if (!chosen.has(element.id)) continue;
      const from = originOf(draft, element.parentId);
      element.frame.x = Math.round(element.frame.x + from.x - to.x);
      element.frame.y = Math.round(element.frame.y + from.y - to.y);
      if (groupId === undefined) delete element.parentId;
      else element.parentId = groupId;
    }
    // Last in the array draws on top among its siblings.
    draft.elements = [
      ...draft.elements.filter((element) => !chosen.has(element.id)),
      ...draft.elements.filter((element) => chosen.has(element.id)),
    ];
  };
  const result = ProjectSchema.safeParse(produce(project, recipe));
  if (!result.success) {
    const reason = result.error.issues[0]?.message ?? "the project would no longer be valid";
    return {
      error: `Can't move ${moving.length === 1 ? "that layer" : "those layers"}: ${reason}.`,
    };
  }
  return { recipe };
}

/* ── Alignment ──────────────────────────────────────────────────────────── */

export type Align = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom";

/**
 * Align elements to their shared bounds, or a single element to its container (the artboard,
 * or its group). Elements must share a parent, since frames are in its coordinates.
 */
export const align =
  (ids: string[], edge: Align): Recipe =>
  (draft) => {
    const elements = draft.elements.filter((element) => ids.includes(element.id));
    if (elements.length === 0 || elements.some((e) => e.parentId !== elements[0]!.parentId)) return;
    const parent = elements[0]!.parentId ? byId(draft).get(elements[0]!.parentId) : undefined;
    const box =
      elements.length === 1
        ? parent
          ? { x: 0, y: 0, width: parent.frame.width, height: parent.frame.height }
          : { x: 0, y: 0, width: draft.project.width, height: draft.project.height }
        : boundsOf(elements);
    for (const element of elements) {
      const f = element.frame;
      if (edge === "left") f.x = box.x;
      if (edge === "hcenter") f.x = Math.round(box.x + (box.width - f.width) / 2);
      if (edge === "right") f.x = box.x + box.width - f.width;
      if (edge === "top") f.y = box.y;
      if (edge === "vcenter") f.y = Math.round(box.y + (box.height - f.height) / 2);
      if (edge === "bottom") f.y = box.y + box.height - f.height;
    }
  };

/** Space three or more elements evenly between the outermost two, by equal gaps. */
export const distribute =
  (ids: string[], axis: "horizontal" | "vertical"): Recipe =>
  (draft) => {
    const elements = draft.elements.filter((element) => ids.includes(element.id));
    if (elements.length < 3 || elements.some((e) => e.parentId !== elements[0]!.parentId)) return;
    const pos = axis === "horizontal" ? "x" : "y";
    const size = axis === "horizontal" ? "width" : "height";
    const sorted = [...elements].sort((a, b) => a.frame[pos] - b.frame[pos]);
    const first = sorted[0]!;
    const last = sorted.at(-1)!;
    const span = last.frame[pos] + last.frame[size] - first.frame[pos];
    const total = sorted.reduce((sum, e) => sum + e.frame[size], 0);
    const gap = (span - total) / (sorted.length - 1);
    let cursor = first.frame[pos] + first.frame[size] + gap;
    for (const element of sorted.slice(1, -1)) {
      element.frame[pos] = Math.round(cursor);
      cursor += element.frame[size] + gap;
    }
  };
