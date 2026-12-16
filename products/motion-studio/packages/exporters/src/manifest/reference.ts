import {
  sampleProject,
  passDuration,
  markerTimes,
  projectDuration,
  timelineDuration,
  sampleTrack,
  withoutHidden,
  type Project,
} from "@motion-studio/core";
import type { Manifest } from "./index";

export const REVIEW_WIDTHS = [375, 768, 1440] as const;
export type Measurement = {
  slot: string;
  property: "x" | "y" | "opacity";
  expected: number;
  tolerance: number;
};
export type ReferenceFrame = { time: number; values: Measurement[] };

/** Each controlled wrapper lives in its own row. Offsets start at its own resting bounds. */
export function referenceFrames(input: Project, manifest: Manifest, reduced: boolean) {
  if (manifest.mode !== "binding") throw Error("Inspection requires an explicit WAAPI binding.");
  const { project } = withoutHidden(input);
  const tracks = project.timelines.flatMap((t) => t.tracks);
  if (!tracks.length) throw Error("No animated tracks to inspect.");
  const wrappers = manifest.slots.map(({ name }) => {
    const element = project.elements.find((e) => e.id === name)!;
    return { name, width: element.frame.width, height: element.frame.height };
  });
  const duration = projectDuration(project);
  const times = new Set([0, duration / 4, duration / 2, (3 * duration) / 4, duration]);
  for (const t of project.timelines) {
    const localTimes = new Set<number>();
    for (const track of t.tracks) {
      for (const [i, key] of track.keyframes.entries()) {
        localTimes.add(key.t);
        const next = track.keyframes[i + 1];
        if (!next) continue;
        const span = next.t - key.t;
        for (const fraction of [0.25, 0.5, 0.75]) localTimes.add(key.t + span * fraction);
        // Probe local overshoot and undershoot of springs and non-monotone curves.
        if (typeof key.ease === "object") {
          let prior = Number(key.v),
            direction = 0;
          for (let step = 1; step <= 64; step++) {
            const value = Number(sampleTrack(track, key.t + (span * step) / 64));
            const slope = Math.sign(value - prior);
            if (direction * slope < 0) localTimes.add(key.t + (span * (step - 1)) / 64);
            prior = value;
            if (slope) direction = slope;
          }
        }
      }
    }
    for (const time of localTimes) times.add(time);
    if (!t.playback || t.playback.plays === 1) continue;
    const d = passDuration(t);
    const samples = [...localTimes];
    for (const local of [0, d, ...samples, ...t.markers.map((m) => m.t)]) {
      for (const at of markerTimes(local, d, t.playback)) {
        times.add(at);
        if (times.size > 96) throw Error("Inspection supports at most 96 sample times.");
        if (local === 0 || local === d)
          for (const x of [at - 1, at + 1]) if (x >= 0 && x <= duration) times.add(x);
      }
    }
  }
  if (
    times.size > 96 ||
    wrappers.length > 8 ||
    wrappers.some((w) => w.width > 2048 || w.height > 1024)
  )
    throw Error("Inspection supports 8 slots up to 2048 × 1024 and 96 sample times.");
  const frames: ReferenceFrame[] = [...times]
    .sort((a, b) => a - b)
    .map((time) => {
      const values = sampleProject(project, reduced ? duration : time);
      return {
        time,
        values: tracks.map((track) => ({
          slot: track.target,
          property: track.property as Measurement["property"],
          expected: Number(values.get(track.target)?.[track.property]),
          // Same tolerances as engines/src/parity-fixtures.ts.
          tolerance: track.property === "opacity" ? 0.01 : 0.5,
        })),
      };
    });
  return {
    duration,
    wrappers,
    frames,
    durations: project.timelines
      .flatMap((t) =>
        t.tracks.map((track) =>
          t.playback && t.playback.plays > 1 ? timelineDuration(t) : track.keyframes.at(-1)!.t,
        ),
      )
      .sort((a, b) => a - b),
  };
}
