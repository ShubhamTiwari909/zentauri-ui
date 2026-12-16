import {
  planOperations,
  staggerChildren,
  timelineDuration,
  type Timeline,
  type Project,
} from "@motion-studio/core";
import { ChevronDown } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { playback } from "../../state/playback-store";
import { useSessionStore } from "../../state/session-store";
import { documentStore } from "../../state/document-store";
import { PreviewFrame } from "../TryCanvas";

type Props = { project: Project; timeline: Timeline };
const button =
  "rounded-control px-3 py-1.5 text-label font-semibold hover:bg-row-hover disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-accent";
const field =
  "mt-1 w-full min-w-0 rounded-control border border-rule bg-surface px-2 py-1.5 text-ink focus-visible:ring-2 focus-visible:ring-accent";

function initialRows({ project, timeline }: Props) {
  return timeline.tracks.map((track, i) => {
    const count =
      track.stagger?.from === "center" ? staggerChildren(project, track.target).length : 0;
    const firstDelay = track.stagger && count > 0 && count % 2 === 0 ? track.stagger.each / 2 : 0;
    const name = project.elements.find((e) => e.id === track.target)?.name ?? track.id;
    return {
      id: "row-" + i,
      name,
      trackIds: [track.id],
      anchor: "absolute",
      offset: String(track.keyframes[0]!.t + firstDelay),
      percent: "100",
      duration: "",
      reverse: false,
    };
  });
}
type Row = ReturnType<typeof initialRows>[number];
function item(row: Row) {
  const relative = row.anchor.startsWith("row-");
  const offset = row.offset === "" ? NaN : Number(row.offset);
  return {
    id: row.id,
    name: row.name,
    trackIds: row.trackIds,
    reverse: row.reverse,
    ...(row.duration !== "" && { durationMs: Number(row.duration) }),
    ...(row.anchor === "absolute"
      ? { atMs: offset }
      : {
          offsetMs: offset,
          ...(relative
            ? {
                after: {
                  id: row.anchor,
                  progress: row.percent === "" ? NaN : Number(row.percent) / 100,
                },
              }
            : row.anchor === "previous"
              ? { previous: true }
              : { markerId: row.anchor.slice(7) }),
        }),
  };
}
export function Sequence(props: Props) {
  const [open, show] = useState(false);
  return (
    <>
      <button
        type="button"
        className={button}
        disabled={!props.timeline.tracks.length}
        onClick={() => {
          playback.pause();
          show(true);
        }}
      >
        Sequence
      </button>
      {open && <Panel {...props} close={() => show(false)} />}
    </>
  );
}
function Panel({ project, timeline, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [source] = useState(project);
  const [active] = useState(timeline);
  const [rows, setRows] = useState(() => initialRows({ project, timeline }));
  const [time, seek] = useState(0);
  const [error, setError] = useState("");
  const result = useMemo(
    () =>
      planOperations(source, [
        { op: "composeSequence", version: 1, timelineId: active.id, items: rows.map(item) },
      ]),
    [active, source, rows],
  );
  const report = result.ok ? result.sequences?.[0] : undefined;
  const issue = result.ok ? undefined : result.issues[0];
  const stale = source !== project || timeline !== active;
  const before = timelineDuration(active, source);
  const end = Math.max(before, report?.durationMs ?? 0);
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  function apply() {
    if (stale || !result.ok || !report) return;
    const doc = documentStore.getState();
    if (doc.project !== source) {
      setError("Document changed. Reopen Sequence.");
      return;
    }
    const index = source.timelines.indexOf(active);
    const session = useSessionStore.getState();
    const selected = session.selectedKeys
      .filter((k) => active.tracks.some((t) => t.id === k.trackId))
      .map((k) => {
        const map = report.sourceMap.find((m) => m.trackId === k.trackId);
        const at = map?.fromMs.indexOf(k.t) ?? -1;
        return at < 0 ? k : { ...k, t: map!.toMs[at]! };
      });
    doc.change("Bake sequence · " + active.name, (draft) => {
      draft.timelines[index] = result.project.timelines[index]!;
    });
    if (selected.length) session.selectKeys(null, selected);
    close();
  }
  const conflict = issue?.itemId ?? rows[Number(issue?.path.match(/items\[(\d+)\]/)?.[1])]?.id;
  return (
    <dialog
      ref={dialog}
      aria-labelledby="sequence-title"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(58rem,95vw)] max-h-[92vh] overflow-auto rounded-lg border border-rule bg-surface p-5 text-label text-ink shadow-2xl backdrop:bg-black/60"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 id="sequence-title" className="text-base font-semibold">
          Sequence · {active.name}
        </h2>
        <output className="font-semibold tabular-nums">
          {report ? "Total " + report.durationMs + " ms" : "Resolve conflicts"}
        </output>
      </header>
      <p className="my-2 text-ink-soft">
        Choose a start for each action. Offsets can be negative. Baking writes editable keys and
        removes the links.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          Source · {before} ms
          <div className="mt-1 h-32">
            <PreviewFrame project={source} active={active.id} time={Math.min(time, end)} />
          </div>
        </div>
        <div>
          Preview
          <div className="mt-1 h-32">
            {result.ok ? (
              <PreviewFrame
                project={result.project}
                active={active.id}
                time={Math.min(time, end)}
              />
            ) : (
              <p className="p-4 text-ink-soft">Fix the highlighted row to preview.</p>
            )}
          </div>
        </div>
      </div>
      <label className="my-3 flex items-center gap-3">
        Scrub
        <input
          className="flex-1"
          type="range"
          aria-label="Sequence playhead"
          min={0}
          max={Math.ceil(end)}
          value={Math.min(time, end)}
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
        <span className="tabular-nums">{Math.min(time, end)} ms</span>
      </label>
      <div className="max-h-[41vh] overflow-auto p-1">
        {rows.map((row, i) => {
          const range = report?.placements.find((p) => p.id === row.id);
          function update(patch: Partial<Row>) {
            setRows(rows.map((r) => (r === row ? { ...r, ...patch } : r)));
          }
          function move(delta: number) {
            const next = rows.slice();
            next.splice(i, 1);
            next.splice(i + delta, 0, row);
            setRows(next);
          }
          const relative = row.anchor.startsWith("row-");
          return (
            <fieldset
              key={row.id}
              className={
                "mb-2 grid grid-cols-[1.3fr_1.4fr_.7fr_.8fr_.9fr_auto] items-end gap-2 rounded-control border p-2 " +
                (row.id === conflict ? "border-error" : "border-rule")
              }
            >
              <legend className="px-1 font-semibold">
                {row.trackIds.join(", ")}{" "}
                {range && " · " + range.startMs + "–" + range.endMs + " ms"}
              </legend>
              <label>
                Name
                <input
                  aria-label={"Name " + (i + 1)}
                  maxLength={160}
                  className={field}
                  value={row.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label className="relative">
                Start
                <select
                  data-row={row.id}
                  aria-label={"Start " + (i + 1)}
                  className={field + " appearance-none pe-8 forced-colors:appearance-auto"}
                  value={row.anchor}
                  onChange={(e) => update({ anchor: e.target.value, offset: "0" })}
                >
                  <option value="absolute">Timeline start</option>
                  <option value="previous">Previous end</option>
                  {active.markers.map((m) => (
                    <option key={m.id} value={"marker:" + m.id}>
                      Marker · {m.label}
                    </option>
                  ))}
                  {rows
                    .filter((r) => r !== row)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · {r.trackIds.join(", ")}
                      </option>
                    ))}
                </select>
                <ChevronDown
                  aria-hidden
                  className="pointer-events-none absolute end-2 bottom-2 size-4 forced-colors:hidden"
                />
              </label>
              <label>
                At %
                <input
                  type="number"
                  aria-label={"Progress " + (i + 1)}
                  min={0}
                  max={100}
                  disabled={!relative}
                  className={field + " disabled:opacity-40"}
                  value={row.percent}
                  onChange={(e) => update({ percent: e.target.value })}
                />
              </label>
              <label>
                Offset ms
                <input
                  type="number"
                  aria-label={"Offset " + (i + 1)}
                  className={field}
                  value={row.offset}
                  onChange={(e) => update({ offset: e.target.value })}
                />
              </label>
              <label>
                Duration ms
                <input
                  type="number"
                  aria-label={"Duration " + (i + 1)}
                  className={field}
                  placeholder="Original"
                  min={1}
                  value={row.duration}
                  onChange={(e) => update({ duration: e.target.value })}
                />
              </label>
              <div className="flex items-center gap-1">
                <label>
                  <input
                    type="checkbox"
                    aria-label={"Reverse " + (i + 1)}
                    checked={row.reverse}
                    onChange={(e) => update({ reverse: e.target.checked })}
                  />{" "}
                  Reverse
                </label>
                <button
                  className={button}
                  type="button"
                  disabled={!i}
                  aria-label={"Move up " + (i + 1)}
                  onClick={() => move(-1)}
                >
                  ↑
                </button>
                <button
                  className={button}
                  type="button"
                  disabled={i === rows.length - 1}
                  aria-label={"Move down " + (i + 1)}
                  onClick={() => move(1)}
                >
                  ↓
                </button>
              </div>
              {range && end > 0 && (
                <div
                  aria-hidden
                  className="relative col-span-full h-1 overflow-hidden rounded-full bg-rule"
                >
                  <div
                    className="absolute inset-y-0 min-w-px rounded-full bg-accent"
                    style={{
                      left: (100 * range.startMs) / end + "%",
                      width: (100 * (range.endMs - range.startMs)) / end + "%",
                    }}
                  />
                  <div
                    className="absolute inset-y-0 w-px bg-time"
                    style={{ left: (100 * Math.min(time, end)) / end + "%" }}
                  />
                </div>
              )}
            </fieldset>
          );
        })}
      </div>
      {issue && (
        <div role="alert" className="text-error">
          {issue.cycle
            ? issue.cycle.map((id) => rows.find((r) => r.id === id)?.name ?? id).join(" → ")
            : issue.message}
          {conflict && (
            <button
              className={button}
              onClick={() =>
                dialog.current
                  ?.querySelector<HTMLSelectElement>('[data-row="' + conflict + '"]')
                  ?.focus()
              }
            >
              Go to row
            </button>
          )}
        </div>
      )}
      {(stale || error) && (
        <p role="alert" className="text-error">
          {error || "Project changed. Reopen Sequence."}
        </p>
      )}
      {result.ok && result.warnings.map((w) => <p key={w}>{w}</p>)}
      <footer className="mt-3 flex justify-end gap-2">
        <button type="button" className={button} onClick={close}>
          Cancel
        </button>
        <button
          type="button"
          className={button + " bg-accent text-surface enabled:hover:bg-accent"}
          disabled={stale || !result.ok || !result.changes.length}
          onClick={apply}
        >
          Bake sequence
        </button>
      </footer>
    </dialog>
  );
}
