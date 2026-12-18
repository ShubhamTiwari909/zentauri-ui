import type { Draft, Json } from "./workspace";

const text = (value: unknown) => (typeof value === "string" ? value : undefined);
const times = (keyframes: Json[]) => keyframes.map((k) => Number(k.t)).filter(Number.isFinite);

/**
 * A project without its keyframes: what exists and where, enough to plan edits (layer ids,
 * track ids with their target, property and time span) at a small fraction of the full size.
 * A finished piece with baked simulations is hundreds of kilobytes as a document.
 */
export function outline(draft: Draft) {
  return {
    schemaVersion: draft.schemaVersion,
    project: draft.project,
    ...(draft.depth ? { depth: true } : {}),
    elements: draft.elements.map((el) => ({
      id: el.id,
      type: text(el.type),
      ...(text(el.parentId) && { parentId: text(el.parentId) }),
      ...(el.behavior ? { behavior: true } : {}),
      ...(el.locked ? { locked: true } : {}),
      ...(el.hidden ? { hidden: true } : {}),
    })),
    timelines: draft.timelines.map((timeline) => ({
      id: timeline.id,
      trigger: text((timeline.trigger as Json | undefined)?.type),
      tracks: timeline.tracks.map((track) => {
        const t = times(track.keyframes);
        return {
          id: track.id,
          target: text(track.target),
          property: text(track.property),
          startMs: t.length ? Math.min(...t) : 0,
          endMs: t.length ? Math.max(...t) : 0,
        };
      }),
    })),
  };
}
