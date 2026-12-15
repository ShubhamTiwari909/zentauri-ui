import { planOperations, timelineDuration, type Project, type Timeline } from "@motion-studio/core";
import type { KeyRef } from "./edits";
import { documentStore } from "./document-store";
import { useSessionStore } from "./session-store";

export function rangeOf(project: Project, timeline: Timeline, keys: KeyRef[]) {
  if (!keys.length) return { start: 0, end: timelineDuration(timeline, project) };
  return keys.reduce(
    ({ start, end }, k) => ({ start: Math.min(k.t, start), end: Math.max(k.t, end) }),
    { start: Infinity, end: 0 },
  );
}
export function retime(
  project: Project,
  timeline: Timeline,
  keys: KeyRef[],
  duration: number,
  markers: boolean,
  stagger: boolean,
) {
  const { start, end } = rangeOf(project, timeline, keys);
  return planOperations(project, [
    {
      op: "scaleTime",
      timelineId: timeline.id,
      factor: duration / (end - start),
      ...(keys.length && { keys }),
      markers: markers ? "scale" : "keep",
      stagger: stagger ? "scale" : "keep",
    },
  ]);
}

export function applyRetime(source: Project, candidate: Project, id: string, keys: KeyRef[]) {
  const doc = documentStore.getState();
  if (doc.project !== source) throw new Error("This project changed. Close and preview again.");
  const index = source.timelines.findIndex((t) => t.id === id);
  const before = source.timelines[index]!;
  const after = candidate.timelines[index]!;
  const mapped = keys.map(({ trackId, t }) => {
    const track = before.tracks.findIndex((item) => item.id === trackId);
    const key = before.tracks[track]!.keyframes.findIndex((k) => k.t === t);
    return { trackId, t: after.tracks[track]!.keyframes[key]!.t };
  });
  doc.change("Retime " + before.name, (draft) => {
    draft.timelines[index] = after;
  });
  if (keys.length) useSessionStore.getState().selectKeys(null, mapped);
}
