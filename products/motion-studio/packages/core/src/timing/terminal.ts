import type { Track } from "../schema";
import type { Playback } from "./clock";
export function endsHidden(tracks: Track[], playback: Playback | null | undefined) {
  return (
    playback?.direction === "alternate" &&
    playback.plays % 2 === 0 &&
    tracks.some(
      (t) =>
        ["opacity", "scale"].includes(t.property) &&
        t.keyframes[0]?.v === 0 &&
        t.keyframes.some((k) => k.v !== 0),
    )
  );
}
