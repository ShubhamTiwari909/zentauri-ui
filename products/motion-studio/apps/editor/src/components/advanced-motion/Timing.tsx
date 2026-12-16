import {
  passDuration,
  planOperations,
  timelineDuration,
  type Project,
  type Timeline,
} from "@motion-studio/core";
import { useLayoutEffect, useRef, useState } from "react";
import { playback } from "../../state/playback-store";
import { useSessionStore } from "../../state/session-store";
import { applyRetime } from "../../state/retime";

type Props = { project: Project; timeline: Timeline };
const button =
  "rounded-control px-3 py-1.5 text-label font-semibold hover:bg-row-hover disabled:opacity-50";
const field =
  "block w-full mt-1 rounded-control border border-rule bg-surface px-2 py-1.5 text-ink";
export function Timing(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={button}
        onClick={() => {
          playback.pause();
          setOpen(true);
        }}
      >
        Timing
      </button>
      {open && <Review {...props} close={() => setOpen(false)} />}
    </>
  );
}
function Review({ project, timeline, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [source] = useState(project);
  const [keys] = useState(() =>
    useSessionStore
      .getState()
      .selectedKeys.filter((k) => timeline.tracks.some((t) => t.id === k.trackId)),
  );
  const [trackIds, select] = useState(() => [...new Set(keys.map((k) => k.trackId))]);
  const [markerId, marker] = useState("");
  const [edge, align] = useState("start");
  const [offset, shift] = useState("0");
  const [plays, count] = useState(String(timeline.playback?.plays ?? 1));
  const [direction, direct] = useState<string>(timeline.playback?.direction ?? "normal");
  const [gap, delay] = useState(String(timeline.playback?.gapMs ?? 0));
  const [error, setError] = useState("");
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const timelineId = timeline.id;
  const load = timeline.trigger.type === "load";
  const operations = [];
  if (load)
    operations.push({
      op: "setPlayback",
      timelineId,
      playback:
        plays === "1" && direction === "normal" && gap === "0"
          ? null
          : { plays: Number(plays), direction, gapMs: gap ? Number(gap) : NaN },
    });
  if (markerId)
    operations.push({
      op: "alignMarker",
      timelineId,
      markerId,
      trackIds,
      edge,
      offsetMs: offset ? Number(offset) : NaN,
    });
  const result = planOperations(project, operations);
  const candidate = result.ok ? result.project : project;
  const after = candidate.timelines.find((t) => t.id === timelineId)!;
  const delta = result.ok ? result.changes.find((c) => c.trackId) : undefined;
  const issue =
    error ||
    (source !== project
      ? "Project changed. Reopen Timing."
      : markerId && !trackIds.length
        ? "Select tracks to align."
        : !result.ok
          ? result.issues[0]?.message
          : "");
  function apply() {
    if (issue || !result.ok) return;
    try {
      applyRetime(source, candidate, timelineId, keys);
      close();
    } catch {
      setError("Project changed. Reopen Timing.");
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="timing-title"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(29rem,92vw)] max-h-[88vh] overflow-auto rounded-lg border border-rule bg-surface p-5 text-label text-ink shadow-2xl backdrop:bg-black/60"
    >
      <h2 id="timing-title" className="mb-4 text-base font-semibold">
        Timing · {timeline.name}
      </h2>
      {load && (
        <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label>
            Total plays
            <input
              className={field}
              type="number"
              min="1"
              max="100"
              value={plays}
              onChange={(e) => count(e.target.value)}
            />
          </label>
          <label>
            Direction
            <select className={field} value={direction} onChange={(e) => direct(e.target.value)}>
              <option value="normal">Normal</option>
              <option value="alternate">Alternate</option>
            </select>
          </label>
          <label>
            Gap (ms)
            <input
              className={field}
              type="number"
              min="0"
              max="60000"
              value={gap}
              onChange={(e) => delay(e.target.value)}
            />
          </label>
        </fieldset>
      )}
      <p className="my-3 text-ink-soft">
        Keys and markers use one pass. Preview Loop replays the whole sequence.
      </p>
      <label>
        Align to marker
        <select className={field} value={markerId} onChange={(e) => marker(e.target.value)}>
          <option value="">Keep key times</option>
          {timeline.markers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} · {m.t} ms · {m.id}
            </option>
          ))}
        </select>
      </label>
      {!timeline.markers.length && <p className="mt-2">Add a marker to align tracks.</p>}
      {markerId && (
        <fieldset className="my-3 grid gap-2">
          <legend>Move whole tracks once</legend>
          {timeline.tracks.map((t) => (
            <label key={t.id}>
              <input
                type="checkbox"
                checked={trackIds.includes(t.id)}
                onChange={(e) =>
                  select(
                    e.target.checked ? [...trackIds, t.id] : trackIds.filter((id) => id !== t.id),
                  )
                }
              />{" "}
              {t.target} · {t.property}
            </label>
          ))}
          <label>
            Align edge
            <select className={field} value={edge} onChange={(e) => align(e.target.value)}>
              <option value="start">Start</option>
              <option value="end">End</option>
            </select>
          </label>
          <label>
            Offset (ms)
            <input
              className={field}
              type="number"
              value={offset}
              onChange={(e) => shift(e.target.value)}
            />
          </label>
        </fieldset>
      )}
      <div aria-live="polite" className="my-4 rounded-control border border-rule p-3">
        {issue || (
          <>
            {delta && <>Shift {Number(delta.after) - Number(delta.before)} ms · </>}Pass{" "}
            {passDuration(after, candidate)} ms · End {timelineDuration(after, candidate)} ms ·
            Holds {direction === "alternate" && Number(plays) % 2 === 0 ? "initial" : "final"} pose
            {Number(plays) > 1 && (
              <p>Web Animations export supports transforms and opacity up to five seconds.</p>
            )}
          </>
        )}
      </div>
      <footer className="flex justify-end gap-2">
        <button type="button" className={button} onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className="rounded-control bg-ink px-3 py-1.5 font-semibold text-surface disabled:opacity-50"
          disabled={!!issue || !result.ok || !result.changes.length}
          onClick={apply}
        >
          Apply timing
        </button>
      </footer>
    </dialog>
  );
}
