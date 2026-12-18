import { expect, it } from "vitest";
import { clicks, waveform, wav, mixAudio, decodeWav } from "./audio";
import { mediaTimeline, type Sidecar } from "./timeline";
import { mediaClock } from "./index";
it("keeps beats sample accurate through trims, fades, clipping and silence", () => {
  const samples = clicks(2000, [500, 1500]);
  const data = decodeWav(wav(samples));
  expect(waveform(data).suggestions.map((s) => s.atMs)).toEqual([500, 1500]);
  const mix = mixAudio(1600, [{ data, trimMs: 500, atMs: 100, fadeMs: 20, gain: 2 }]);
  expect(mix[4800]).toBe(0);
  expect(mix[52800]).toBe(1);
  expect(waveform(mixAudio(100, [])).suggestions).toEqual([]);
  expect(() => decodeWav(new Uint8Array(44))).toThrow();
});
it("maps trimmed clips and crossfades, escapes subtitles and rejects overlaps", () => {
  const sidecar: Sidecar = {
    version: 1,
    beats: [],
    scenes: [
      { inMs: 100, durationMs: 1100, fadeMs: 0 },
      { inMs: 20, durationMs: 1100, fadeMs: 200 },
    ],
    burn: true,
    captions: [{ startMs: 500, endMs: 1000, text: "<A>" }],
  };
  const timeline = mediaTimeline(2000, sidecar);
  expect(timeline.at(1000)).toEqual({
    layers: [
      { time: 1100, opacity: 1 },
      { time: 120, opacity: 0.5 },
    ],
  });
  expect(timeline.at(500).caption).toBe("<A>");
  expect(timeline.vtt).toContain("&lt;A&gt;");
  expect(() =>
    mediaTimeline(2000, { ...sidecar, captions: [...sidecar.captions, ...sidecar.captions] }),
  ).toThrow();
});
it("handles portrait, square and landscape with ordered rational times", () => {
  for (const [width, height] of [
    [360, 640],
    [360, 360],
    [640, 360],
  ] as const) {
    const clock = mediaClock({
      version: 1,
      width,
      height,
      rangeMs: [0, 1001],
      format: "png-sequence",
      alpha: true,
      fps: { num: 30000, den: 1001 },
    });
    expect(clock.count).toBe(30);
    for (let i = 1; i < clock.count; i++) expect(clock.time(i)).toBeGreaterThan(clock.time(i - 1));
  }
});
