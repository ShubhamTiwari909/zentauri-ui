export type Cue = { startMs: number; endMs: number; text: string };
export type Scene = { inMs: number; durationMs: number; fadeMs: number };
export type Sidecar = {
  version: 1;
  scenes: Scene[];
  captions: Cue[];
  burn: boolean;
  beats: number[];
};
export function mediaTimeline(duration: number, sidecar: Sidecar) {
  const { scenes, captions, beats } = sidecar;
  if (sidecar.version !== 1 || scenes.length > 32 || captions.length > 128 || beats.length > 128)
    throw Error("Invalid media sidecar.");
  let total = 0;
  const clips = scenes.map(({ inMs, durationMs, fadeMs }, i) => {
    if (
      ![inMs, durationMs, fadeMs].every(Number.isSafeInteger) ||
      inMs < 0 ||
      inMs > 86400000 ||
      durationMs <= 0 ||
      fadeMs < 0 ||
      fadeMs >= durationMs ||
      (i === 0 && fadeMs !== 0) ||
      (i > 0 && fadeMs > scenes[i - 1]!.durationMs - scenes[i - 1]!.fadeMs)
    )
      throw Error("Invalid scene or overlapping fades.");
    const start = total - fadeMs;
    total = start + durationMs;
    return { start, end: total, inMs, fadeMs };
  });
  if (clips.length && total !== duration)
    throw Error("Scene lengths minus crossfades must fill the range.");
  captions.forEach(({ startMs, endMs, text }, i) => {
    if (
      !Number.isInteger(startMs) ||
      !Number.isInteger(endMs) ||
      startMs < (captions[i - 1]?.endMs ?? 0) ||
      endMs <= startMs ||
      endMs > duration ||
      !text.trim() ||
      text.length > 200 ||
      /[\r\n\0]/.test(text)
    )
      throw Error("Use ordered, non-overlapping, single-line captions inside the clip.");
  });
  if (
    beats.some(
      (t, i) => !Number.isInteger(t) || t < 0 || t >= duration || t <= (beats[i - 1] ?? -1),
    )
  )
    throw Error("Use ordered distinct beats inside the clip.");
  const stamp = (t: number) => new Date(t).toISOString().slice(11, 23);
  const vtt =
    "WEBVTT\n\n" +
    captions
      .map(
        (c) =>
          stamp(c.startMs) +
          " --> " +
          stamp(c.endMs) +
          "\n" +
          c.text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") +
          "\n\n",
      )
      .join("");
  return {
    vtt,
    at(t: number) {
      const caption = captions.find((c) => t >= c.startMs && t < c.endMs);
      const layers = clips
        .filter((c) => t >= c.start && t < c.end)
        .map((c) => ({
          time: c.inMs + t - c.start,
          opacity: c.fadeMs ? Math.min(1, (t - c.start) / c.fadeMs) : 1,
        }));
      return { layers, ...(sidecar.burn && caption ? { caption: caption.text } : {}) };
    },
  };
}
