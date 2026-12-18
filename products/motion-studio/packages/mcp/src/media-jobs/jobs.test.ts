import { it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ProjectSchema } from "@motion-studio/core";
import fixture from "../../../../examples/media-fixtures/slider.motionstudio.json" with { type: "json" };
import { MediaJobs, availableSpace, requestSchema } from "./jobs";
const input = requestSchema.parse({
  version: 1,
  projectId: "demo",
  revision: 4,
  width: 640,
  height: 360,
  rangeMs: [0, 2000],
  fps: { num: 30, den: 1 },
  format: "png-sequence",
  alpha: true,
});
const project = ProjectSchema.parse(fixture);
it("rejects missing space, caller flags, foreign jobs and unsupported formats", async () => {
  expect(() => availableSpace(123, 222)).toThrow("Insufficient");
  expect(() => requestSchema.parse({ ...input, args: ["-i"] })).toThrow();
  const jobs = new MediaJobs(tmpdir());
  expect(() => jobs.get("foreign")).toThrow();
  await expect(jobs.start({ ...input, format: "gif" }, project)).rejects.toThrow("Unsupported");
  await expect(jobs.start({ ...input, format: "webm" }, project)).rejects.toThrow("even");
  if (!process.env.MOTION_STUDIO_FFMPEG)
    await expect(jobs.start({ ...input, format: "webm", alpha: false }, project)).rejects.toThrow(
      "requires local FFmpeg",
    );
});
async function wait(jobs: MediaJobs, id: string, until = Infinity) {
  for (let i = 0; i < 1200; i++) {
    const state = jobs.get(id);
    if (state.status !== "running" || state.frames >= until) return state;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw Error("Job stalled");
}
it.runIf(process.env.MOTION_STUDIO_INSPECT === "1")(
  "keeps a completed sequence on cancellation",
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "media-run-"));
    try {
      const jobs = new MediaJobs(dir);
      const first = await wait(jobs, (await jobs.start(input, project)).id);
      expect(first.status, first.error).toBe("complete");
      const manifest = JSON.parse(await readFile(join(dir, first.manifest!), "utf8"));
      expect(manifest.files.length).toBe(60);
      expect(manifest.times[30]).toBe(1000);
      const next = await jobs.start(input, project);
      await wait(jobs, next.id, 25);
      jobs.get(next.id, true);
      expect((await wait(jobs, next.id)).status).toBe("cancelled");
      expect(await readdir(dir)).toEqual([first.directory]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
  50000,
);
it.runIf(process.env.MOTION_STUDIO_INSPECT === "1" && !!process.env.MOTION_STUDIO_FFMPEG)(
  "decodes VP9 and verifies Opus timing",
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "media-codec-"));
    try {
      const jobs = new MediaJobs(dir);
      const state = await wait(
        jobs,
        (
          await jobs.start(
            {
              ...input,
              format: "webm",
              alpha: false,
              sidecar: { version: 1, beats: [500, 1500], captions: [], burn: false, scenes: [] },
            },
            project,
          )
        ).id,
      );
      expect(state.status, state.error).toBe("complete");
      const file = join(dir, state.directory!, "movie.webm");
      const decode = (args: string[]) =>
        execFileSync(process.env.MOTION_STUDIO_FFMPEG!, [
          "-v",
          "error",
          "-i",
          file,
          ...args,
          "pipe:1",
        ]);
      const rgb = decode([
        "-vf",
        "select=eq(n\\,30),crop=2:2:320:180",
        "-frames:v",
        "1",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
      ]);
      expect(rgb.length).toBe(12);
      [255, 68, 0].forEach((v, i) => expect(Math.abs(v - rgb[i]!)).toBeLessThan(12));
      const pcm = decode(["-vn", "-f", "s16le", "-ac", "1", "-ar", "48000"]);
      for (const ms of [500, 1500]) {
        let at = -1;
        for (let i = 48 * (ms - 15); i < 48 * (ms + 15); i++)
          if (Math.abs(pcm.readInt16LE(i * 2)) > 8000) {
            at = i;
            break;
          }
        expect(Math.abs(at - 48 * ms)).toBeLessThan(96);
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
  50000,
);
