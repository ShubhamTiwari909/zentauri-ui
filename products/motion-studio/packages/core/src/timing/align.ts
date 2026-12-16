import type { Project, Track } from "../schema";
import { staggerChildren } from "../split";
import { staggerDelays } from "../sample";

export function lastDelay(project: Project, track: Track) {
  if (!track.stagger) return 0;
  const delays = staggerDelays(track.stagger, staggerChildren(project, track.target).length);
  return Math.max(delays[0] ?? 0, delays.at(-1) ?? 0);
}
export function alignmentDelta(
  project: Project,
  tracks: Track[],
  edge: "start" | "end",
  destination: number,
) {
  const earliest = Math.min(...tracks.map((t) => t.keyframes[0]!.t));
  const start = Math.min(
    ...tracks.map((t) => {
      const stagger = t.stagger;
      const count = stagger?.from === "center" ? staggerChildren(project, t.target).length : 0;
      const delay = stagger && count > 0 && count % 2 === 0 ? stagger.each / 2 : 0;
      return t.keyframes[0]!.t + delay;
    }),
  );
  const end = Math.max(...tracks.map((t) => t.keyframes.at(-1)!.t + lastDelay(project, t)));
  const delta = destination - (edge === "start" ? start : end);
  return Number.isSafeInteger(delta) &&
    earliest + delta >= 0 &&
    end + delta <= Number.MAX_SAFE_INTEGER
    ? delta
    : null;
}
