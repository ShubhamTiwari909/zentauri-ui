import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dirname, isAbsolute, join } from "node:path";
import type { MediaPlan } from "../../../exporters/src/media-plan";
const run = promisify(execFile);
export async function encoder() {
  const exe = process.env.MOTION_STUDIO_FFMPEG;
  if (!exe || !isAbsolute(exe)) return;
  const probe = join(dirname(exe), process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
  try {
    const opts = { timeout: 5000, maxBuffer: 1024 * 1024 };
    const { stdout } = await run(exe, ["-hide_banner", "-encoders"], opts);
    if (!/\blibvpx-vp9\b/.test(stdout) || !/\blibopus\b/.test(stdout)) return;
    await run(probe, ["-version"], opts);
    const version = (await run(exe, ["-version"], opts)).stdout.split("\n")[0];
    return {
      version,
      async encode(
        cwd: string,
        plan: MediaPlan,
        count: number,
        audio: boolean,
        signal: AbortSignal,
      ) {
        const options = { cwd, signal, timeout: 120000, maxBuffer: 65536 };
        const fps = plan.fps.num + "/" + plan.fps.den;
        const file = "movie.webm";
        await run(
          exe,
          [
            "-nostdin",
            "-v",
            "error",
            "-n",
            "-protocol_whitelist",
            "file",
            "-f",
            "image2",
            "-framerate",
            fps,
            "-start_number",
            "0",
            "-i",
            "%06d.png",
            ...(audio
              ? ["-protocol_whitelist", "file", "-f", "wav", "-i", "mix.wav", "-c:a", "libopus"]
              : []),
            "-pix_fmt",
            "yuv420p",
            "-c:v",
            "libvpx-vp9",
            "-threads",
            "2",
            "-deadline",
            "good",
            "-cpu-used",
            "5",
            "-crf",
            "18",
            "-b:v",
            "0",
            "-map_metadata",
            "-1",
            file,
          ],
          options,
        );
        const result = await run(
          probe,
          [
            "-v",
            "error",
            "-protocol_whitelist",
            "file",
            "-count_frames",
            "-show_entries",
            "stream=codec_name,width,height,pix_fmt,nb_read_frames,sample_rate:format=duration",
            "-of",
            "json",
            file,
          ],
          options,
        );
        const metadata = JSON.parse(result.stdout) as {
          format: { duration: string };
          streams: {
            codec_name: string;
            width: number;
            height: number;
            pix_fmt: string;
            nb_read_frames: string;
            sample_rate: string;
          }[];
        };
        const stream = metadata.streams.find((s) => s.codec_name === "vp9");
        const seconds = Number(metadata.format.duration);
        if (
          !stream ||
          stream.width !== plan.width ||
          stream.height !== plan.height ||
          stream.pix_fmt !== "yuv420p" ||
          Number(stream.nb_read_frames) !== count ||
          !Number.isFinite(seconds) ||
          Math.abs(seconds - (plan.rangeMs[1] - plan.rangeMs[0]) / 1000) >
            plan.fps.den / plan.fps.num ||
          (audio &&
            !metadata.streams.some((s) => s.codec_name === "opus" && s.sample_rate === "48000"))
        )
          throw Error("Encoder verification failed.");
        return metadata;
      },
    };
  } catch {
    return;
  }
}
