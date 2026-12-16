import { z } from "zod";
export const PlaybackSchema = z.strictObject({
  plays: z.number().int().min(1).max(100).default(1),
  direction: z.enum(["normal", "alternate"]).default("normal"),
  gapMs: z.number().int().min(0).max(60000).default(0),
});
export type Playback = z.infer<typeof PlaybackSchema>;
export function sequenceDuration(d: number, p?: Playback) {
  if (!p) return d;
  const total = d * p.plays + (p.plays - 1) * p.gapMs;
  if (!(d >= 0) || (p.plays > 1 && d === 0) || !(total <= Number.MAX_SAFE_INTEGER))
    throw new RangeError("Playback requires a safe duration and a nonempty repeated pass.");
  return total;
}
export function playbackPosition(elapsed: number, d: number, p: Playback) {
  const total = sequenceDuration(d, p);
  const t = Math.min(total, Math.max(0, elapsed));
  const stride = d + p.gapMs;
  const pass = t === total ? p.plays - 1 : Math.floor(t / stride);
  const phase = t === total ? d : t - pass * stride;
  const reverse = p.direction === "alternate" && pass % 2 === 1;
  const local = Math.min(phase, d);
  return {
    pass,
    reverse,
    gap: phase >= d && pass < p.plays - 1,
    localMs: reverse ? d - local : local,
  };
}
// One occurrence per pass. Coincident endpoints keep their pass identity.
export function markerTimes(at: number, d: number, p: Playback) {
  if (at < 0 || at > d) return [];
  return Array.from(
    { length: p.plays },
    (_, i) => i * (d + p.gapMs) + (p.direction === "alternate" && i % 2 ? d - at : at),
  );
}
