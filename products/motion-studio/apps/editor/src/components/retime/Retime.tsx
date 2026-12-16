import { expandStagger, timelineDuration, type Project, type Timeline } from "@motion-studio/core";
import { analyzeExport } from "@motion-studio/exporters";
import { TimerReset, X } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { playback } from "../../state/playback-store";
import { applyRetime, rangeOf, retime } from "../../state/retime";
import { useSessionStore } from "../../state/session-store";
import { PreviewFrame } from "../TryCanvas";
import { Checkpoints } from "./Checkpoints";
import { loadExportOptions } from "../../lib/export-options";

type Props = { project: Project; timeline: Timeline };
const button =
  "rounded-control px-3 py-1.5 text-label font-semibold hover:bg-row-hover disabled:opacity-50";
const ms = (time: number) => Math.round(time * 10) / 10 + " ms";

export function Retime({ project, timeline }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="flex shrink-0 items-center gap-1.5 px-3 font-semibold text-label hover:bg-row-hover"
        onClick={() => {
          playback.pause();
          setOpen(true);
        }}
      >
        <TimerReset size={14} aria-hidden />
        Retime
      </button>
      {open && <Review project={project} timeline={timeline} close={() => setOpen(false)} />}
    </>
  );
}

function Review({ project, timeline, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const keys = useSessionStore((state) => state.selectedKeys);
  const range = rangeOf(project, timeline, keys);
  const span = range.end - range.start;
  const [duration, setDuration] = useState(String(span));
  const [markers, setMarkers] = useState(!keys.length);
  const [stagger, setStagger] = useState(!keys.length);
  const [original, setOriginal] = useState(false);
  const [relative, setRelative] = useState(false);
  const [progress, setProgress] = useState(0.5);
  const [options] = useState(loadExportOptions);
  const [error, setError] = useState("");
  const result = useMemo(
    () => retime(project, timeline, keys, Number(duration), markers, stagger),
    [project, timeline, keys, duration, markers, stagger],
  );
  const candidate = result.ok ? result.project : project;
  const after = candidate.timelines.find((t) => t.id === timeline.id)!;
  const beforeMs = timelineDuration(timeline, project);
  const afterMs = timelineDuration(after, candidate);
  const shown = original ? beforeMs : afterMs;
  const limit = relative ? shown : Math.max(beforeMs, afterMs);
  const at = progress * limit;
  const report = useMemo(() => analyzeExport(candidate, options), [candidate, options]);
  const hasStagger = timeline.tracks.some((t) => t.stagger);
  const ends = expandStagger(candidate).timelines.find((t) => t.id === timeline.id)!.tracks;
  const issue = !span
    ? "Select keys at two different times or clear the selection to retime the whole timeline."
    : !Number(duration)
      ? "Enter a positive duration."
      : !result.ok
        ? result.issues[0]?.message
        : undefined;
  const apply = () => {
    if (!result.ok || issue) return;
    try {
      applyRetime(project, result.project, timeline.id, keys);
      close();
    } catch {
      setError("The document changed. Preview the edit again.");
    }
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="retime-title"
      className="m-auto w-[min(64rem,92vw)] overflow-hidden rounded-lg border border-rule bg-surface text-ink shadow-2xl backdrop:bg-black/60"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3">
        <h2 id="retime-title" className="font-semibold">
          Retime · {timeline.name}
        </h2>
        <span className="mr-auto text-label text-ink-soft">
          {keys.length ? keys.length + " selected keys" : "Whole timeline"}
        </span>
        <button type="button" className={button} aria-label="Close retime" onClick={close}>
          <X size={15} />
        </button>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_20rem] h-[min(58vh,30rem)]">
        <section className="flex min-h-0 flex-col gap-3 bg-raised p-4">
          <div className="flex items-center gap-1">
            {[true, false].map((before) => (
              <button
                type="button"
                key={String(before)}
                className={button + " aria-pressed:bg-ink aria-pressed:text-surface"}
                aria-pressed={original === before}
                disabled={!before && !!issue}
                onClick={() => setOriginal(before)}
              >
                {before ? "Original" : "Preview"}
              </button>
            ))}
            <output className="ml-auto font-mono text-label">
              {ms(at)} / {ms(shown)}
            </output>
          </div>
          <div className="min-h-0 flex-1">
            <PreviewFrame project={original ? project : candidate} time={at} active={timeline.id} />
          </div>
          <input
            aria-label="Comparison playhead"
            type="range"
            min={0}
            max={1000}
            value={Math.round(progress * 1000)}
            onChange={(e) => setProgress(Number(e.target.value) / 1000)}
            aria-valuetext={ms(at)}
          />
          <div className="flex items-center justify-between text-label">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={relative}
                onChange={(e) => setRelative(e.target.checked)}
              />
              Match progress
            </label>
            <span className="text-ink-soft">
              {relative
                ? Math.round(progress * 100) + "% of each version"
                : "Same time in both versions"}
            </span>
          </div>
        </section>
        <section
          aria-label="Timing controls"
          className="flex min-h-0 flex-col gap-4 overflow-y-auto border-l border-rule p-4"
        >
          <label className="flex items-center justify-between font-semibold">
            Duration (ms)
            <input
              aria-label="Duration (ms)"
              className="w-28 rounded-control border border-rule bg-raised px-2 py-1 text-right font-mono"
              type="number"
              min="1"
              step="any"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </label>
          <div>
            <div className="flex justify-between text-label text-ink-soft">
              <span>Start · {ms(range.start)}</span>
              <span>End · {ms(range.start + Number(duration))}</span>
            </div>
            <input
              className="w-full"
              type="range"
              aria-label="Range end"
              min={range.start + 1}
              max={range.start + Math.max(span * 3, Number(duration), 1)}
              value={range.start + Number(duration)}
              onChange={(e) => setDuration(String(Number(e.target.value) - range.start))}
            />
            <div className="flex justify-between">
              {[0.5, 1, 1.5, 2].map((factor) => (
                <button
                  key={factor}
                  type="button"
                  className={button + " border border-rule"}
                  onClick={() => setDuration(String(span * factor))}
                >
                  {factor}×
                </button>
              ))}
            </div>
          </div>
          {!!timeline.markers.length && (
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={markers}
                onChange={(e) => setMarkers(e.target.checked)}
              />
              Scale markers
            </label>
          )}
          {hasStagger && (
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={stagger}
                onChange={(e) => setStagger(e.target.checked)}
              />
              Scale stagger delays
            </label>
          )}
          {issue || error ? (
            <p role="alert" className="text-error">
              {issue || error}
            </p>
          ) : (
            result.ok && (
              <>
                <p role="status" className="flex justify-between text-label">
                  Playback{" "}
                  <span className="font-mono text-accent">
                    {ms(beforeMs)} → {ms(afterMs)}
                  </span>
                </p>
                {result.warnings.map((w) => (
                  <p key={w} className="text-label">
                    {w}
                  </p>
                ))}
                <details className="text-label">
                  <summary className="cursor-pointer">
                    {result.changes.length} changes · Review timing
                  </summary>
                  {result.changes.map((c) => (
                    <p key={c.trackId + c.path} className="mt-1 break-words">
                      {c.trackId} {c.path} · {String(c.before)} → {String(c.after)} ms
                    </p>
                  ))}
                  {hasStagger &&
                    ends.map((t) => (
                      <p key={t.id}>
                        {t.target} · {t.property} ends at {ms(t.keyframes.at(-1)!.t)}
                      </p>
                    ))}
                </details>
                <div className="text-label text-ink-soft">
                  {report.targetId} ·{" "}
                  {report.requiresScript ? "JavaScript required" : "Runs without JavaScript"}
                  {report.issues.map((i) => (
                    <p key={i.message}>{i.message}</p>
                  ))}
                </div>
              </>
            )
          )}
          {import.meta.env.VITE_STUDIO_CLOUD !== "true" && (
            <Checkpoints project={project} close={close} />
          )}
        </section>
      </div>
      <footer className="flex items-center justify-end gap-3 border-t border-rule px-5 py-3">
        <button type="button" className={button} onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="rounded-control bg-accent px-4 py-2 text-label font-semibold text-surface disabled:opacity-50"
          disabled={!!issue || !result.ok || !result.changes.length}
          onClick={apply}
        >
          Apply timing
        </button>
      </footer>
    </dialog>
  );
}
