import { useLayoutEffect, useRef, useState } from "react";
import {
  projectDuration,
  resolveForPlayback,
  withoutHidden,
  type Project,
} from "@motion-studio/core";
import type { VisualReport } from "@motion-studio/exporters";
import { playback } from "../../state/playback-store";
import { useSessionStore } from "../../state/session-store";
import { PreviewFrame } from "../TryCanvas";
import { readReport } from "./report";

// Decode validated PNG bytes without making any report value an address.
function FrameImage({ png, label, className }: { png: string; label: string; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const node = canvas.current!;
    let disposed = false;
    node.width = 0;
    async function paint() {
      const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      try {
        if (disposed) return;
        node.width = bitmap.width;
        node.height = bitmap.height;
        node.getContext("2d")!.drawImage(bitmap, 0, 0);
      } finally {
        bitmap.close();
      }
    }
    void paint().catch(() => {
      if (disposed) return;
      node.width = 240;
      node.height = 48;
      const ctx = node.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#fef2f2";
        ctx.fillRect(0, 0, 240, 48);
        ctx.fillStyle = "#991b1b";
        ctx.font = "16px system-ui";
        ctx.fillText("Unable to decode frame", 12, 30);
      }
    });
    return () => {
      disposed = true;
    };
  }, [png]);
  return (
    <canvas
      ref={canvas}
      className={className}
      role={label ? "img" : "presentation"}
      aria-label={label || undefined}
    />
  );
}
const button =
  "rounded-control px-3 py-1.5 text-label font-semibold hover:bg-row-hover focus-visible:ring-2 focus-visible:ring-accent";
export function VisualReview({ project }: { project: Project }) {
  const [open, show] = useState(false);
  const [before, pin] = useState<Project>();
  return (
    <>
      <button
        className={button}
        onClick={() => {
          playback.pause();
          show(true);
        }}
      >
        Frames
      </button>
      {open && <Review project={project} before={before} pin={pin} close={() => show(false)} />}
    </>
  );
}
function Review({
  project,
  before,
  pin,
  close,
}: {
  project: Project;
  before: Project | undefined;
  pin: (project: Project | undefined) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [source] = useState(project);
  const [report, setReport] = useState<VisualReport>();
  const [error, setError] = useState("");
  const [index, choose] = useState(0);
  const [time, seek] = useState(0);
  const [playing, play] = useState(false);
  const [diff, showDiff] = useState(false);
  const [end] = useState(() => projectDuration(resolveForPlayback(withoutHidden(source).project)));
  const frame = report?.frames[index];
  const at = frame?.time ?? time;
  const sequence = report?.frames
    .filter((f) => f.width === frame?.width)
    .sort((a, b) => a.time - b.time);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    if (!playing || !report || !frame) return;
    const next = report.frames.findIndex(
      (f) => f.width === frame.width && f.time === sequence?.find((cell) => cell.time > at)?.time,
    );
    const timer = setTimeout(
      () => {
        if (next === -1) play(false);
        else choose(next);
      },
      next === -1 ? 0 : Math.max(16, report.frames[next]!.time - at),
    );
    return () => clearTimeout(timer);
  }, [playing, report, frame, sequence, at]);
  const stale = project !== source;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="frames-title"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto max-h-[90vh] w-[min(56rem,94vw)] overflow-auto rounded-lg border border-rule bg-surface p-5 text-label text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between">
        <h2 id="frames-title" className="text-base font-semibold">
          Frame review
        </h2>
        <button className={button} onClick={close}>
          Close
        </button>
      </header>
      <div className="my-3 flex flex-wrap items-center gap-2">
        <button
          className={button + " border border-rule"}
          onClick={() => pin(before ? undefined : source)}
        >
          {before ? "Clear before" : "Pin as before"}
        </button>
        <label>
          Load MCP report{" "}
          <input
            type="file"
            accept=".json"
            className="max-w-56"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              play(false);
              choose(0);
              setReport(undefined);
              setError("");
              showDiff(false);
              try {
                setReport(await readReport(file, source, end));
              } catch (err) {
                setError(err instanceof Error ? err.message : "Unable to open report.");
              }
            }}
          />
        </label>
        {report && (
          <button
            className={button}
            onClick={() => {
              play(false);
              setReport(undefined);
              seek(at);
            }}
          >
            Live view
          </button>
        )}
      </div>
      {stale ? (
        <p role="alert">Project changed. Reopen Frames to refresh.</p>
      ) : (
        <>
          {error && (
            <p className="text-error" role="alert">
              {error}
            </p>
          )}
          <p className="my-2 text-ink-soft">
            {report
              ? report.source +
                " · " +
                report.status +
                " · revision " +
                report.revision +
                " · " +
                report.browser +
                (report.reduced ? " · reduced" : " · full")
              : "Live preview · Import report.json from render_scene to check viewport clipping or compare the standalone export."}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              {before ? "Before · " + before.project.name : "Full motion"}
              <div className="mt-1 h-52">
                <PreviewFrame project={before ?? source} active="" time={at} />
              </div>
            </div>
            <div>
              {frame
                ? (diff ? "Difference" : report?.source) + " · " + frame.width + " px"
                : before
                  ? "After"
                  : "Reduced motion"}
              <div className="mt-1 h-52 bg-raised">
                {frame ? (
                  <FrameImage
                    className="h-full w-full object-contain"
                    label="Captured frame"
                    png={diff && frame.diff ? frame.diff : frame.png}
                  />
                ) : (
                  <PreviewFrame project={source} active="" time={before ? at : end} />
                )}
              </div>
            </div>
          </div>
          <div className="my-3 flex items-center gap-3">
            <output>{at} ms</output>
            <input
              className="min-w-0 flex-1"
              type="range"
              aria-label="Review time"
              min={0}
              max={sequence ? sequence.length - 1 : end}
              value={sequence && frame ? sequence.indexOf(frame) : time}
              onChange={(e) => {
                play(false);
                const value = e.target.valueAsNumber;
                if (sequence && report) choose(report.frames.indexOf(sequence[value]!));
                else seek(value);
              }}
            />
            {sequence && sequence.length > 1 && report && (
              <button
                className={button}
                onClick={() => {
                  if (!playing) choose(report.frames.indexOf(sequence[0]!));
                  play(!playing);
                }}
              >
                {playing ? "Stop" : "Play frames"}
              </button>
            )}
            {frame?.diff && (
              <button className={button} aria-pressed={diff} onClick={() => showDiff(!diff)}>
                Show diff
              </button>
            )}
          </div>
          <div className="flex gap-2 overflow-x-auto p-1">
            {report?.frames.map((f, i) => (
              <button
                key={i}
                aria-pressed={index === i}
                className="shrink-0 rounded-control border border-rule p-1 aria-pressed:ring-2 aria-pressed:ring-accent"
                onClick={() => {
                  play(false);
                  choose(i);
                }}
              >
                <FrameImage label="" className="h-16 w-32 object-contain" png={f.png} />
                {f.width} px · {f.time} ms{f.issues.length ? " · !" : ""}
              </button>
            ))}
          </div>
          {frame?.issues.map((issue, i) => (
            <button
              key={i}
              className={button + " block text-left"}
              onClick={() => {
                const session = useSessionStore.getState();
                session.setActiveTimeline(null);
                session.select(
                  source.elements.find((el) => el.id === issue.elementId)?.id ??
                    source.elements.find((el) => el.id === issue.elementId.replace(/__\d+$/, ""))
                      ?.id ??
                    null,
                );
                playback.seek(at);
                close();
              }}
            >
              {issue.elementId} · {issue.message} · {issue.suggestion} Jump to {at} ms
            </button>
          ))}
        </>
      )}
    </dialog>
  );
}
