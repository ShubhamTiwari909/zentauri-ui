import { Direction } from "./direction/Direction";
import { VisualReview } from "./visual/VisualReview";
import { Sequence } from "./choreography/Sequence";
import { Timing } from "./advanced-motion/Timing";
import { Retime } from "./retime/Retime";
import type { Project, Timeline, Trigger } from "@motion-studio/core";
import { Trash2 } from "lucide-react";
import { timelineLabel } from "../lib/project";
import { documentStore, useDocumentStore } from "../state/document-store";
import { addInteraction, deleteTimeline, renameTimeline, setTrigger } from "../state/edits";
import { useSessionStore } from "../state/session-store";
import { NumberField, TextField } from "./fields";

const change = (...args: Parameters<ReturnType<typeof documentStore.getState>["change"]>) =>
  documentStore.getState().change(...args);

const chip =
  "flex h-6 shrink-0 items-center gap-1.5 rounded-control px-2 text-label font-semibold transition-colors";
const select =
  "h-6 rounded-control border border-rule bg-raised px-1.5 text-label text-ink outline-none focus:border-accent disabled:cursor-not-allowed disabled:text-ink-soft/50";

type NewTrigger = "hover" | "click" | "scroll" | "view" | "pin";
const NEW_TRIGGERS: { id: NewTrigger; label: string; hint: string }[] = [
  { id: "hover", label: "Hover", hint: "plays while the pointer is over it" },
  { id: "click", label: "Click", hint: "plays when it's clicked" },
  { id: "scroll", label: "Scroll", hint: "follows the page's scroll past it" },
  { id: "view", label: "In view", hint: "plays while it's in view" },
  { id: "pin", label: "Pinned scroll", hint: "pins the whole animation while it plays" },
];

/** Where along the target a scroll line sits: its top, middle or bottom. */
const EDGES = [
  { value: 0, label: "top" },
  { value: 0.5, label: "middle" },
  { value: 1, label: "bottom" },
];

const MOVES = new Set(["x", "y", "scale", "rotate"]);

/**
 * The project's timelines, one tab each: the page's load animation, then every hover, click,
 * scroll and in-view timeline. The active one is what the tracks, the inspector and playback
 * show. New ones start on the selected layer; the active one's trigger is edited in the row below.
 */
export function TimelineStrip({
  project,
  active,
}: {
  project: Project;
  active: Timeline | undefined;
}) {
  const timingError = useDocumentStore((s) => s.timingError);
  const selectedId = useSessionStore((state) => state.selectedId);
  const setActiveTimeline = useSessionStore((state) => state.setActiveTimeline);
  const selected = project.elements.find((element) => element.id === selectedId);

  // A pin pins the whole animation, so it needs no layer; it can't share a page with scroll or
  // in-view timelines, and there's one at most.
  const types = new Set(project.timelines.map((timeline) => timeline.trigger.type));
  const pinned = types.has("pin");
  const scrolling = types.has("scroll") || types.has("view");
  const unavailable = (type: NewTrigger) =>
    type === "pin"
      ? pinned
        ? "already pinned"
        : scrolling
          ? "not with scroll or in-view timelines"
          : null
      : !selected
        ? "select a layer first"
        : pinned && (type === "scroll" || type === "view")
          ? "not in a pinned project"
          : null;

  const add = (type: NewTrigger) => {
    if (unavailable(type)) return;
    const result = addInteraction(project, type, selectedId ?? "");
    if (!result) return;
    change(
      `Add ${NEW_TRIGGERS.find((t) => t.id === type)!.label.toLowerCase()} timeline`,
      result.recipe,
    );
    setActiveTimeline(result.id);
  };

  return (
    <>
      <div className="flex h-8 shrink-0 border-b border-rule bg-surface">
        <div className="flex w-68 shrink-0 items-center gap-2 border-r border-rule pr-2 pl-4">
          <span className="label-caps">Timelines</span>
          <label className="ml-auto flex items-center">
            <span className="sr-only">Add a timeline on the selected layer</span>
            <select
              className={`${select} w-24`}
              value=""
              title={
                selected
                  ? `Add a timeline that ${selected.name} triggers`
                  : "Select a layer to trigger a timeline, or pin the whole animation"
              }
              onChange={(event) => add(event.target.value as NewTrigger)}
            >
              <option value="" disabled>
                + Add…
              </option>
              {NEW_TRIGGERS.map((trigger) => {
                const reason = unavailable(trigger.id);
                return (
                  <option key={trigger.id} value={trigger.id} disabled={reason !== null}>
                    {trigger.label}: {reason ?? trigger.hint}
                  </option>
                );
              })}
            </select>
          </label>
        </div>

        <div
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-3"
          role="group"
          aria-label="Timelines"
        >
          {project.timelines.map((timeline) => {
            const isActive = timeline.id === active?.id;
            return (
              <button
                key={timeline.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTimeline(timeline.id)}
                className={`${chip} ${
                  isActive
                    ? "text-accent ring-1 ring-accent ring-inset"
                    : "text-ink hover:bg-row-hover"
                }`}
              >
                {timelineLabel(project, timeline)}
              </button>
            );
          })}
        </div>
        {timingError && (
          <span role="alert" className="text-label font-semibold text-error">
            {timingError} Check Timing.
          </span>
        )}
        <Direction project={project} />
        <VisualReview project={project} />
        {active && <Sequence project={project} timeline={active} />}
        {active && <Timing project={project} timeline={active} />}
        {active && <Retime project={project} timeline={active} />}
      </div>
      {active && active.trigger.type !== "load" && (
        <TriggerRow project={project} timeline={active} trigger={active.trigger} />
      )}
    </>
  );
}

/** The active interaction's trigger: its name, its layer, and what its trigger type needs. */
function TriggerRow({
  project,
  timeline,
  trigger,
}: {
  project: Project;
  timeline: Timeline;
  trigger: Exclude<Trigger, { type: "load" }>;
}) {
  const setActiveTimeline = useSessionStore((state) => state.setActiveTimeline);
  const update = (next: Trigger, key?: string) =>
    change(
      "Change trigger",
      setTrigger(timeline.id, next),
      key ? { coalesceKey: `trigger:${key}` } : undefined,
    );
  const verb = {
    hover: "Hover on",
    click: "Click on",
    scroll: "Scroll past",
    view: "When in view:",
    pin: "Pins the animation to the top of the window for",
  }[trigger.type];
  // A scroll or in-view target that moves in its own timeline moves the lines it's measured by.
  const movesItself =
    (trigger.type === "scroll" || trigger.type === "view") &&
    timeline.tracks.some((track) => track.target === trigger.target && MOVES.has(track.property));

  return (
    <div
      className="flex h-9 shrink-0 border-b border-rule bg-surface"
      aria-label="Trigger"
      role="group"
    >
      <div className="flex w-68 shrink-0 items-center gap-2 border-r border-rule pr-2 pl-4">
        <span className="label-caps">Trigger</span>
        <div className="ml-auto w-40">
          <TextField
            label="Name"
            value={timeline.name}
            required
            onCommit={(name, key) =>
              change("Rename timeline", renameTimeline(timeline.id, name), {
                coalesceKey: `timeline-name:${key}`,
              })
            }
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto px-3">
        {trigger.type === "pin" ? (
          <div className="flex shrink-0 items-center gap-1.5 text-label text-ink-soft">
            {verb}
            <div className="w-28">
              <NumberField
                label="Windows"
                value={trigger.length}
                min={0.5}
                max={10}
                step={0.5}
                onCommit={(length, key) => update({ ...trigger, length }, `pin:${key}`)}
              />
            </div>
            of scroll, and plays across them.
          </div>
        ) : (
          <label className="flex shrink-0 items-center gap-1.5 text-label text-ink-soft">
            {verb}
            <select
              className={select}
              value={trigger.target}
              onChange={(event) => update({ ...trigger, target: event.target.value })}
            >
              {project.elements.map((element) => (
                <option key={element.id} value={element.id}>
                  {element.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {trigger.type === "hover" && (
          <span className="text-label text-ink-soft">Plays on enter, reverses on leave.</span>
        )}
        {trigger.type === "click" && (
          <label className="flex shrink-0 items-center gap-1.5 text-label text-ink-soft">
            Each click
            <select
              className={select}
              value={trigger.action}
              onChange={(event) =>
                update({ ...trigger, action: event.target.value as "toggle" | "restart" })
              }
            >
              <option value="toggle">plays it forward, then back</option>
              <option value="restart">plays it from the start</option>
            </select>
          </label>
        )}
        {trigger.type === "scroll" &&
          (["start", "end"] as const).map((point) => (
            <div
              key={point}
              className="flex shrink-0 items-center gap-1.5 text-label text-ink-soft"
            >
              {point === "start" ? "Starts when its" : "ends when its"}
              <select
                aria-label={point === "start" ? "Start edge" : "End edge"}
                className={select}
                value={trigger[point][0]}
                onChange={(event) =>
                  update({ ...trigger, [point]: [Number(event.target.value), trigger[point][1]] })
                }
              >
                {EDGES.map((edge) => (
                  <option key={edge.value} value={edge.value}>
                    {edge.label}
                  </option>
                ))}
              </select>
              reaches
              <div className="w-28">
                <NumberField
                  label={point === "start" ? "Start" : "End"}
                  value={Math.round(trigger[point][1] * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  onCommit={(value, key) =>
                    update(
                      { ...trigger, [point]: [trigger[point][0], value / 100] },
                      `${point}:${key}`,
                    )
                  }
                />
              </div>
              {point === "start" ? "down the window," : "down."}
            </div>
          ))}
        {trigger.type === "view" && (
          <>
            <div className="w-32 shrink-0">
              <NumberField
                label="Inset"
                value={Math.round(trigger.inset * 100)}
                min={0}
                max={45}
                suffix="%"
                onCommit={(value, key) =>
                  update({ ...trigger, inset: value / 100 }, `inset:${key}`)
                }
              />
            </div>
            <label className="flex shrink-0 items-center gap-1.5 text-label text-ink-soft">
              <input
                type="checkbox"
                checked={trigger.once}
                onChange={(event) => update({ ...trigger, once: event.target.checked })}
                className="accent-accent"
              />
              Only the first time
            </label>
            <span className="text-label text-ink-soft">
              {trigger.once
                ? "Plays once it comes into view."
                : "Plays in view, reverses when it leaves."}
            </span>
          </>
        )}
        {movesItself && (
          <span className="text-label text-error" role="note">
            This layer moves in this timeline, which moves the line it's measured by. Trigger it
            from a layer that stays put.
          </span>
        )}
        <button
          type="button"
          aria-label={`Delete ${timelineLabel(project, timeline)}`}
          title="Delete this timeline and its tracks"
          onClick={() => {
            change("Delete timeline", deleteTimeline(timeline.id));
            setActiveTimeline(null);
          }}
          className="ml-auto grid size-6 shrink-0 place-items-center rounded-control text-ink-soft transition-colors hover:bg-row-hover hover:text-error"
        >
          <Trash2 size={13} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </div>
  );
}
