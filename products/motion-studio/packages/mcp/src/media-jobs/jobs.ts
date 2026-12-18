import { createHash, randomUUID } from "node:crypto";
import { mkdir, statfs, rm, writeFile, rename, realpath, lstat, unlink } from "node:fs/promises";
import { createReadStream, existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Browser } from "playwright";
import { canonicalJson, type Project } from "@motion-studio/core";
import { mediaSource, mediaClock, rasterFrame, frameName } from "../../../exporters/src/media-plan";
import { mediaTimeline } from "../../../exporters/src/media-plan/timeline";
import {
  wav,
  clicks,
  mixAudio,
  decodeWav,
  waveform,
} from "../../../exporters/src/media-plan/audio";
import { resolvePath } from "../files";
import { localRunner } from "../inspection";
import { encoder } from "./encoder";
const ms = z.number().int().min(0).max(86400000);
export const requestSchema = z.strictObject({
  version: z.literal(1),
  projectId: z.string().min(1).max(160),
  revision: ms,
  rangeMs: z.tuple([ms, ms]),
  fps: z.strictObject({ num: ms, den: ms }),
  width: ms,
  height: ms,
  format: z.enum(["webm", "png-sequence", "mp4", "gif"]),
  alpha: z.boolean(),
  sidecar: z
    .strictObject({
      version: z.literal(1),
      scenes: z.array(z.strictObject({ inMs: ms, durationMs: ms, fadeMs: ms })).max(32),
      captions: z
        .array(z.strictObject({ startMs: ms, endMs: ms, text: z.string().max(200) }))
        .max(128),
      burn: z.boolean(),
      beats: z.array(ms).max(128),
    })
    .optional(),
  audio: z
    .strictObject({
      pcmWavBase64: z
        .string()
        .max(3900000)
        .regex(/^[a-zA-Z0-9+/]+=*$/),
      trimMs: ms,
      atMs: ms,
      fadeMs: ms,
      gain: z.number().min(0).max(2),
    })
    .optional(),
});
type Request = z.output<typeof requestSchema>;
type State = {
  id: string;
  status: "running" | "complete" | "cancelled" | "failed";
  frames: number;
  total: number;
  error?: string;
  manifest?: string;
  sha256?: string;
  directory?: string;
};
const hash = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
const active = new Set<string>();
export function availableSpace(bytes: number, estimate: number) {
  if (bytes < estimate * 2 + 32 * 1024 * 1024) throw Error("Insufficient workspace space.");
}
export class MediaJobs {
  private jobs = new Map<string, { state: State; controller: AbortController }>();
  constructor(private cwd: string) {}
  async capabilities() {
    const runner = localRunner();
    const ready = !!runner && existsSync(runner.executablePath());
    const codec = await encoder();
    return {
      renderer: ready ? "Chromium" : null,
      png: ready,
      webm: ready && !!codec,
      encoder: codec?.version,
      mp4: false,
      gif: false,
      alpha: ["png-sequence"],
      audio: "WAV sidecar or WebM Opus",
      limits: "30 s, 60 fps, 1920 × 1080 landscape or portrait, 150 MP",
    };
  }
  get(id: string, cancel = false) {
    const job = this.jobs.get(id);
    if (!job) throw Error("Unknown job in this workspace.");
    if (cancel && job.state.status === "running") job.controller.abort();
    return { ...job.state };
  }
  async start(input: Request, project: Project) {
    const request = requestSchema.parse(input);
    const root = await realpath(this.cwd);
    if (active.has(root)) throw Error("A workspace render is active.");
    const clock = mediaClock(request);
    const snapshot = structuredClone(project);
    const source = mediaSource(snapshot);
    const duration = request.rangeMs[1] - request.rangeMs[0];
    const sidecar = request.sidecar ?? {
      version: 1 as const,
      beats: [],
      captions: [],
      burn: false,
      scenes: [],
    };
    const timeline = mediaTimeline(duration, sidecar);
    const raw = request.audio ? Buffer.from(request.audio.pcmWavBase64, "base64") : undefined;
    const audio =
      request.audio || sidecar.beats.length
        ? mixAudio(duration, [
            ...(request.audio && raw ? [{ ...request.audio, data: decodeWav(raw) }] : []),
            ...(sidecar.beats.length
              ? [{ data: clicks(duration, sidecar.beats), trimMs: 0, atMs: 0, fadeMs: 0, gain: 1 }]
              : []),
          ])
        : undefined;
    const codec = request.format === "webm" ? await encoder() : undefined;
    if (request.format === "webm" && !codec)
      throw Error("WebM requires local FFmpeg with VP9, Opus and ffprobe.");
    const runner = localRunner();
    if (!runner || !existsSync(runner.executablePath()))
      throw Error("Enable MOTION_STUDIO_INSPECT=1 and install Chromium.");
    const disk = await statfs(root);
    availableSpace(disk.bavail * disk.bsize, clock.estimatedBytes);
    if (active.has(root)) throw Error("A workspace render is active.");
    active.add(root);
    const id = randomUUID(),
      controller = new AbortController(),
      state: State = { id, status: "running", frames: 0, total: clock.count };
    if (this.jobs.size >= 64) this.jobs.delete(this.jobs.keys().next().value!);
    this.jobs.set(id, { state, controller });
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(300000)]);
    const run = async () => {
      let browser: Browser | undefined,
        owned = false,
        owner = 0;
      const scratch = ".media-" + id,
        final = "media-" + id;
      const close = () => {
        void browser?.close().catch(() => {});
      };
      signal.addEventListener("abort", close, { once: true });
      try {
        const dir = await resolvePath(root, scratch);
        await mkdir(dir, { mode: 0o700 });
        owned = true;
        const inode = await lstat(dir);
        owner = inode.ino;
        const check = async () => {
          signal.throwIfAborted();
          if ((await lstat(await resolvePath(root, scratch))).ino !== inode.ino)
            throw Error("Workspace changed.");
        };
        const files: { path: string; sha256: string; bytes: number }[] = [];
        const put = async (name: string, data: Buffer, keep = true) => {
          await check();
          await writeFile(await resolvePath(root, join(scratch, name)), data, { flag: "wx" });
          if (keep) files.push({ path: name, sha256: hash(data), bytes: data.length });
        };
        if (audio) await put("mix.wav", Buffer.from(wav(audio)));
        if (sidecar.captions.length) await put("captions.vtt", Buffer.from(timeline.vtt));
        signal.throwIfAborted();
        browser = await runner.launch({ channel: "chromium", headless: true, timeout: 10000 });
        const page = await browser.newPage({
          deviceScaleFactor: 1,
          serviceWorkers: "block",
          offline: true,
        });
        await page.route("**/*", (r) => r.abort());
        await page.setContent(
          `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">`,
        );
        const plan = { ...request };
        delete plan.audio;
        delete plan.sidecar;
        const times = [];
        for (let i = 0; i < clock.count; i++) {
          signal.throwIfAborted();
          const time = clock.time(i);
          times.push(time);
          const { layers, caption } = timeline.at(time - request.rangeMs[0]);
          const frame = {
            plan,
            layers: (layers.length ? layers : [{ time, opacity: 1 }]).map((l) => ({
              source: source(l.time),
              opacity: l.opacity,
            })),
            ...(caption ? { caption } : {}),
          };
          const data = await page.evaluate(rasterFrame, frame);
          await put(frameName(i), Buffer.from(data, "base64"), !codec);
          state.frames = i + 1;
        }
        let stream;
        if (codec) {
          await check();
          stream = await codec.encode(dir, plan, clock.count, !!audio, signal);
          const file = await resolvePath(root, join(scratch, "movie.webm"));
          const digest = createHash("sha256");
          for await (const chunk of createReadStream(file)) digest.update(chunk);
          files.push({
            path: "movie.webm",
            sha256: digest.digest("hex"),
            bytes: (await lstat(file)).size,
          });
          for (let i = 0; i < clock.count; i++)
            await unlink(await resolvePath(root, join(scratch, frameName(i))));
        }
        const projectDigest = hash(canonicalJson(snapshot));
        const manifest = Buffer.from(
          JSON.stringify(
            {
              version: 1,
              plan,
              projectDigest,
              requestDigest: hash(
                canonicalJson({ request, projectDigest, encoder: codec?.version }),
              ),
              assets: [
                ...snapshot.elements.flatMap((e) => (e.type === "image" ? [hash(e.src)] : [])),
                ...(raw ? [hash(raw)] : []),
              ],
              renderer: browser.version(),
              encoder: codec?.version,
              stream,
              sidecar,
              times,
              files,
              ...(audio ? { waveform: waveform(audio) } : {}),
            },
            null,
            2,
          ),
        );
        await put("manifest.json", manifest, false);
        await check();
        const destination = await resolvePath(root, final);
        if (existsSync(destination)) throw Error("Destination exists.");
        signal.throwIfAborted();
        await rename(dir, destination);
        owned = false;
        Object.assign(state, {
          directory: final,
          manifest: final + "/manifest.json",
          sha256: hash(manifest),
        });
      } catch (e) {
        state.error = signal.aborted
          ? "Render interrupted."
          : e instanceof Error && !e.message.includes(root) && !e.message.includes("Command failed")
            ? e.message.slice(0, 200)
            : "Local render failed.";
      } finally {
        signal.removeEventListener("abort", close);
        await browser?.close().catch(() => {});
        if (owned) {
          const path = await resolvePath(root, scratch);
          if ((await lstat(path)).ino === owner) await rm(path, { recursive: true, force: true });
        }
      }
    };
    void run()
      .catch(() => {
        state.error = "Workspace changed. Check scratch directory.";
      })
      .finally(() => {
        active.delete(root);
        state.status = state.directory
          ? "complete"
          : controller.signal.aborted
            ? "cancelled"
            : "failed";
      });
    return { ...state };
  }
}
