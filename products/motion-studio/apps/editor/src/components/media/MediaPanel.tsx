import { useState, useRef, useEffect, useMemo } from "react";
import { canonicalJson, projectDuration, type Project } from "@motion-studio/core";
import * as media from "@motion-studio/exporters";
import { NumberField, SelectField } from "../fields";
import { action } from "../recipes/Review";
import { videoLayer } from "./video";

const encoder = new TextEncoder();
async function digest(bytes: Uint8Array<ArrayBuffer>) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, "0")).join("");
}
const message = (error: unknown) =>
  error instanceof Error ? error.message : "Media export failed.";
export function MediaPanel({ project }: { project: Project }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const active = useRef<AbortController | null>(null);
  const [duration, setDuration] = useState(
    Math.min(30000, Math.round(projectDuration(project)) || 2000),
  );
  const [fps, setFps] = useState("30");
  const [shape, setShape] = useState("640x360");
  const [poster, setPoster] = useState(false);
  const [alpha, setAlpha] = useState(true);
  const [burn, setBurn] = useState(false);
  const [cues, setCues] = useState("");
  const [beats, setBeats] = useState("");
  const [file, choose] = useState<File>();
  const [trim, setTrim] = useState(0);
  const [completed, progress] = useState<number | null>(null);
  const [notice, notify] = useState("");
  const [image, preview] = useState("");
  useEffect(() => () => active.current?.abort(), []);
  const busy = completed !== null;
  const width = Number(shape.split("x")[0]),
    height = Number(shape.split("x")[1]);
  const rate = fps === "29.97" ? { num: 30000, den: 1001 } : { num: Number(fps), den: 1 };
  const plan: media.MediaPlan = {
    version: 1,
    rangeMs: [0, duration],
    fps: rate,
    width,
    height,
    format: "png-sequence",
    alpha,
  };
  const count = poster ? 1 : Math.ceil((duration * rate.num) / (1000 * rate.den));
  const suggestions = useMemo(() => {
    const times = Array.from(
      { length: Math.min(30, Math.ceil(duration / 1000)) },
      (_, i) => 500 + i * 1000,
    ).filter((t) => t < duration);
    return media.waveform(media.clicks(duration, times)).suggestions;
  }, [duration]);
  const tooBig = count * width * height > 40000000;
  function close() {
    active.current?.abort();
    dialog.current?.close();
    trigger.current?.focus();
  }
  async function render() {
    if (active.current || tooBig) return;
    const job = new AbortController();
    active.current = job;
    const signal = job.signal;
    let video: Awaited<ReturnType<typeof videoLayer>> | undefined;
    notify("");
    progress(0);
    preview("");
    try {
      const source = media.mediaSource(project);
      const clock = media.mediaClock(
        poster ? { ...plan, rangeMs: [duration, duration + 1] } : plan,
      );
      const captions = cues.trim()
        ? cues
            .trim()
            .split("\n")
            .map((line) => {
              const match = /^(\d+)-(\d+) (.+)$/.exec(line);
              if (!match) throw Error("Use one caption per line, for example 0-1000 Hello.");
              return { startMs: Number(match[1]), endMs: Number(match[2]), text: match[3]! };
            })
        : [];
      const markers = beats.trim() ? beats.split(",").map((v) => (v.trim() ? Number(v) : NaN)) : [];
      const sidecar: media.Sidecar = { version: 1, beats: markers, scenes: [], captions, burn };
      const timeline = media.mediaTimeline(duration, sidecar);
      if (file) video = await videoLayer(file, trim, duration, signal);
      const files: Record<string, Uint8Array<ArrayBuffer>> = {};
      const hashes: Record<string, string> = {};
      let bytes = 0;
      const put = async (name: string, data: Uint8Array<ArrayBuffer>) => {
        bytes += data.length;
        if (bytes > 64 * 1024 * 1024)
          throw Error("ZIP input exceeds 64 MiB. Shorten the range or use local MCP.");
        hashes[name] = await digest(data);
        files[name] = data;
      };
      if (!poster && markers.length)
        await put("mix.wav", media.wav(media.clicks(duration, markers)));
      if (captions.length) await put("captions.vtt", encoder.encode(timeline.vtt));
      for (let i = 0; i < count; i++) {
        signal.throwIfAborted();
        const time = clock.time(i);
        const { caption } = timeline.at(time);
        const png = await media.rasterFrame({
          plan,
          layers: [{ source: source(time), opacity: 1 }],
          ...(caption ? { caption } : {}),
          ...(video ? { video: await video.sample(time, width, height) } : {}),
        });
        signal.throwIfAborted();
        if (i % 5 === 0 || i === count - 1) preview("data:image/png;base64," + png);
        await put(
          poster ? "poster.png" : media.frameName(i),
          Uint8Array.from(atob(png), (c) => c.charCodeAt(0)),
        );
        progress(i + 1);
        await new Promise((r) => setTimeout(r, 0));
      }
      const projectDigest = await digest(encoder.encode(canonicalJson(project)));
      const asset = file
        ? { sha256: await digest(new Uint8Array(await file.arrayBuffer())), trimMs: trim }
        : undefined;
      files["manifest.json"] = encoder.encode(
        JSON.stringify(
          {
            plan,
            sidecar,
            projectDigest,
            asset,
            poster,
            times: Array.from({ length: count }, (_, i) => clock.time(i)),
            hashes,
          },
          null,
          2,
        ),
      );
      signal.throwIfAborted();
      const url = URL.createObjectURL(
        new Blob([media.mediaArchive(files)], { type: "application/zip" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = poster ? "poster.zip" : "frames.zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      notify("Downloaded " + count + " PNG" + (count === 1 ? "" : "s") + " and manifest.");
    } catch (error) {
      notify(signal.aborted ? "Render cancelled." : message(error));
    } finally {
      video?.close();
      active.current = null;
      progress(null);
    }
  }
  return (
    <>
      <button
        className={action + " ml-3"}
        ref={trigger}
        onClick={() => dialog.current?.showModal()}
      >
        Media
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="media-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") e.stopPropagation();
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        className="m-auto max-h-[92dvh] w-[min(50rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface text-body text-ink shadow-2xl backdrop:bg-black/60"
      >
        <header className="flex items-center justify-between border-b border-rule px-4 py-3">
          <h2 id="media-title" className="font-semibold">
            Local media export
          </h2>
          <button className={action} onClick={close}>
            Close
          </button>
        </header>
        <fieldset
          disabled={busy}
          onChange={() => {
            notify("");
            preview("");
          }}
          className="grid gap-4 p-4 sm:grid-cols-2"
        >
          <div className="grid min-w-0 content-start gap-2">
            <SelectField
              wide
              label="Format"
              value={poster ? "poster" : "png"}
              onChange={(v) => setPoster(v === "poster")}
            >
              <option value="png">PNG sequence</option>
              <option value="poster">End poster</option>
            </SelectField>
            <SelectField wide label="Aspect" value={shape} onChange={setShape}>
              {["640x360", "360x640", "480x480", "1280x720", "1920x1080"].map((v) => (
                <option key={v} value={v}>
                  {v.replace("x", " × ")}
                </option>
              ))}
            </SelectField>
            <NumberField
              wide
              label="Duration"
              min={1}
              max={30000}
              suffix="ms"
              value={duration}
              onCommit={(v) => setDuration(Math.round(v))}
            />
            {!poster && (
              <SelectField wide label="Frame rate" value={fps} onChange={setFps}>
                {["24", "25", "29.97", "30", "60"].map((v) => (
                  <option key={v} value={v}>
                    {v} fps
                  </option>
                ))}
              </SelectField>
            )}
            <label>
              <input type="checkbox" checked={alpha} onChange={(e) => setAlpha(e.target.checked)} />{" "}
              Transparent background
            </label>
            <label>
              Local WebM background · muted
              <input
                type="file"
                accept="video/webm"
                className="block w-full py-1 text-label"
                onChange={(e) => choose(e.target.files?.[0])}
              />
            </label>
            {file && (
              <NumberField
                wide
                label="Video trim"
                min={0}
                max={30000}
                suffix="ms"
                value={trim}
                onCommit={(v) => setTrim(Math.round(v))}
              />
            )}
            <p className="text-label text-ink-soft">
              Center crop · 30 s, 40 MP, 64 MiB per ZIP. Use local MCP for VP9 WebM with audio. MP4
              and GIF are unavailable.
            </p>
          </div>
          <div className="grid min-w-0 content-start gap-2">
            <label>
              Caption cues · WebVTT
              <textarea
                className="mt-1 block w-full rounded-control border border-rule bg-raised p-2"
                rows={3}
                value={cues}
                onChange={(e) => setCues(e.target.value)}
                placeholder={"0-1000 First title\n1000-2000 Second title"}
              />
            </label>
            <label>
              <input type="checkbox" checked={burn} onChange={(e) => setBurn(e.target.checked)} />{" "}
              Burn captions into frames
            </label>
            {!poster && (
              <>
                <label>
                  Click track · beat times in ms
                  <input
                    className="mt-1 block w-full rounded-control border border-rule bg-raised p-2"
                    placeholder="500, 1500"
                    value={beats}
                    onChange={(e) => setBeats(e.target.value)}
                  />
                </label>
                <button
                  className={action}
                  disabled={!suggestions.length}
                  onClick={() => {
                    setBeats(suggestions.map((s) => s.atMs).join(", "));
                    notify("");
                  }}
                >
                  Accept {suggestions.length} suggested beats · 80%
                </button>
              </>
            )}
            {image && (
              <img alt="Rendered frame" className="h-28 w-full object-contain" src={image} />
            )}
          </div>
        </fieldset>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-rule p-4">
          <div aria-live="polite" className="max-w-[70%]">
            {busy ? completed + " / " : ""}
            {count} frames · {duration / 1000} s · {((count * width * height) / 1e6).toFixed(1)} MP
            <p className="text-label">{tooBig ? "Reduce duration or resolution." : notice}</p>
          </div>
          {busy ? (
            <button className={action} onClick={() => active.current?.abort()}>
              Cancel render
            </button>
          ) : (
            <button className={action} disabled={tooBig} onClick={() => void render()}>
              Render ZIP
            </button>
          )}
        </footer>
      </dialog>
    </>
  );
}
