import {
  sampleTrack,
  type Marker,
  type MotionElement,
  type Project,
  type Track,
} from "@motion-studio/core";
import { Flag, Magnet, Pause, Play, Plus, Repeat, RotateCcw } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { create } from "zustand";
import { activeTimeline, easeLabel, formatValue, propertyLabel, tracksIn } from "../lib/project";
import { snapTargets, snapTime } from "../lib/snap";
import {
  DISPLAY_FPS,
  FOOTAGE_EVERY_FRAMES,
  frameToMs,
  msToFrame,
  timelineSpanMs,
} from "../lib/time";
import { addMarkerAtPlayhead } from "../shortcuts";
import { documentStore } from "../state/document-store";
import {
  addKeyframe,
  clampKeysDelta,
  moveKeyframes,
  moveMarker,
  renameMarker,
  type KeyRef,
} from "../state/edits";
import { playback, SPEEDS, usePlaybackStore } from "../state/playback-store";
import { isKeySelected, useSessionStore } from "../state/session-store";
import { ElementIcon } from "./ElementIcon";
import { TimelineStrip } from "./TimelineStrip";

/** Matches the layers column so track labels sit under the layer list. */
const LABEL_COLUMN = "w-68";
/** The time area's inset inside each row; the ruler, tracks, markers and playhead all share it. */
const TIME_AREA = "relative mr-6 ml-3 flex-1";
const TIME_OVERLAY = "pointer-events-none absolute inset-y-0 right-6 left-[calc(17rem+0.75rem)]";
/** Footage labels this close to the playhead flag are hidden so the flag never covers them. */
const FLAG_CLEARANCE_FRAMES = 6;
/** How close (in screen pixels) a drag must come to a target to snap to it. */
const SNAP_PX = 8;
/** A pointer that moves less than this between down and up is a click, not a box select. */
const CLICK_SLOP_PX = 4;

type Scale = {
  spanMs: number;
  totalFrames: number;
  pct: (ms: number) => string;
  framePct: (frame: number) => string;
  frames: number[];
};

/** Transient drag feedback: the time a drag snapped to, and the box-select rectangle. */
const useDragUi = create<{
  snapGuide: number | null;
  marquee: { left: number; top: number; width: number; height: number } | null;
}>(() => ({ snapGuide: null, marquee: null }));

/** Pointer x over the time area → a frame-snapped time in ms. */
function timeAt(clientX: number, area: Element, totalFrames: number) {
  const rect = area.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  return frameToMs(Math.round(ratio * totalFrames));
}

/** Snap a dragged time to the playhead, markers, other keys and footage lines, if snapping is on. */
function snapDrag(
  candidate: number,
  area: Element,
  scale: Scale,
  exclude: { keys?: KeyRef[]; markerId?: string },
) {
  if (!useSessionStore.getState().snapping) return { t: candidate, snappedTo: null };
  const project = documentStore.getState().project;
  const timeline = project
    ? activeTimeline(project, useSessionStore.getState().activeTimelineId)
    : undefined;
  const tracks = timeline?.tracks ?? [];
  const keyTimes = tracks.flatMap((track) =>
    track.keyframes
      .filter((key) => !exclude.keys?.some((k) => k.trackId === track.id && k.t === key.t))
      .map((key) => key.t),
  );
  const markerTimes = (timeline?.markers ?? [])
    .filter((marker) => marker.id !== exclude.markerId)
    .map((marker) => marker.t);
  const targets = snapTargets({
    playheadMs: Math.round(usePlaybackStore.getState().time),
    markerTimes,
    keyTimes,
    footageMs: frameToMs(FOOTAGE_EVERY_FRAMES),
    spanMs: scale.spanMs,
  });
  const thresholdMs = (SNAP_PX / area.getBoundingClientRect().width) * scale.spanMs;
  return snapTime(candidate, targets, thresholdMs);
}

/**
 * The exposure-sheet timeline. The ruler scrubs. In the track area, click to move the playhead,
 * drag empty space to box-select keys, and drag keys (all selected ones together) to move them,
 * snapping to the playhead, markers, other keys and footage lines. Markers sit in their own lane.
 */
export function Timeline({ project }: { project: Project }) {
  const duration = usePlaybackStore((state) => state.duration);
  const activeId = useSessionStore((state) => state.activeTimelineId);
  const timeline = activeTimeline(project, activeId);
  const markers = timeline?.markers ?? [];
  const lastMarker = markers.reduce((max, marker) => Math.max(max, marker.t), 0);
  const spanMs = timelineSpanMs(Math.max(duration, lastMarker));
  const totalFrames = msToFrame(spanMs);
  const scale: Scale = {
    spanMs,
    totalFrames,
    pct: (ms) => `${(ms / spanMs) * 100}%`,
    framePct: (frame) => `${(frame / totalFrames) * 100}%`,
    frames: Array.from({ length: totalFrames + 1 }, (_, frame) => frame),
  };
  const animated = [...project.elements]
    .reverse()
    .filter((element) => tracksIn(timeline, element.id).length > 0);

  return (
    <section
      aria-label="Timeline"
      className="flex h-full min-h-0 flex-col border-t border-rule bg-raised"
    >
      <TimelineStrip project={project} active={timeline} />
      <div className="flex h-10 shrink-0 border-b border-rule bg-surface">
        <div
          className={`${LABEL_COLUMN} flex shrink-0 items-center gap-1 border-r border-rule px-3`}
        >
          <h2 className="sr-only">Timeline</h2>
          <Transport />
          <span className="ml-auto font-mono text-label text-ink-soft">{DISPLAY_FPS} fps</span>
        </div>
        <Ruler scale={scale} />
      </div>
      <MarkerLane markers={markers} scale={scale} />

      <TrackArea scale={scale}>
        {animated.map((element) => (
          <LayerTracks
            key={element.id}
            element={element}
            tracks={tracksIn(timeline, element.id)}
            scale={scale}
          />
        ))}
        {animated.length === 0 && (
          <p className="px-4 py-3 text-ink-soft">
            {timeline && timeline.trigger.type !== "load"
              ? `Nothing plays on ${timeline.trigger.type} yet. Select a layer and pick a property under Animate in the inspector.`
              : "Nothing animates yet. Select a layer and pick a property under Animate in the inspector."}
          </p>
        )}
        <div className={TIME_OVERLAY} aria-hidden>
          {markers.map((marker) => (
            <span
              key={marker.id}
              className="absolute inset-y-0 w-px border-l border-dashed border-ink-soft/50"
              style={{ left: scale.pct(marker.t) }}
            />
          ))}
          <SnapGuide scale={scale} />
          <Playhead scale={scale} />
        </div>
      </TrackArea>
    </section>
  );
}

const iconButton =
  "grid size-8 place-items-center rounded-control text-ink transition-colors hover:bg-row-hover";

function Transport() {
  const playing = usePlaybackStore((state) => state.playing);
  const loop = usePlaybackStore((state) => state.loop);
  const speed = usePlaybackStore((state) => state.speed);
  return (
    <>
      <button
        type="button"
        onClick={playback.toggle}
        aria-label={playing ? "Pause" : "Play"}
        aria-keyshortcuts="Space"
        title={playing ? "Pause (Space)" : "Play (Space)"}
        className="grid size-8 place-items-center rounded-control bg-ink text-surface transition-colors hover:bg-ink/85"
      >
        {playing ? (
          <Pause size={14} strokeWidth={2} aria-hidden />
        ) : (
          <Play size={14} strokeWidth={2} aria-hidden />
        )}
      </button>
      <button
        type="button"
        onClick={playback.restart}
        aria-label="Restart"
        title="Restart"
        className={iconButton}
      >
        <RotateCcw size={14} strokeWidth={1.75} aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => playback.setLoop(!loop)}
        aria-label="Loop"
        aria-pressed={loop}
        title={loop ? "Loop on" : "Loop off"}
        className={`${iconButton} ${loop ? "text-accent ring-1 ring-accent ring-inset" : ""}`}
      >
        <Repeat size={14} strokeWidth={1.75} aria-hidden />
      </button>
      <label className="ml-1 flex items-center">
        <span className="sr-only">Playback speed</span>
        <select
          value={speed}
          onChange={(event) => playback.setSpeed(Number(event.target.value))}
          className="h-8 rounded-control border border-rule bg-raised px-1.5 font-mono text-label"
        >
          {SPEEDS.map((value) => (
            <option key={value} value={value}>
              {value}×
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

function Ruler({ scale }: { scale: Scale }) {
  const time = usePlaybackStore((state) => state.time);
  const duration = usePlaybackStore((state) => state.duration);
  const currentFrame = msToFrame(time);

  const seekFromPointer = (event: PointerEvent<HTMLElement>) =>
    playback.seek(timeAt(event.clientX, event.currentTarget, scale.totalFrames));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? FOOTAGE_EVERY_FRAMES : 1;
    const seekFrame = (frame: number) => playback.seek(frameToMs(frame));
    const keys: Record<string, () => void> = {
      ArrowLeft: () => seekFrame(currentFrame - step),
      ArrowRight: () => seekFrame(currentFrame + step),
      Home: () => playback.seek(0),
      End: () => playback.seek(duration),
    };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    playback.pause();
    action();
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Playhead"
      aria-valuemin={0}
      aria-valuemax={msToFrame(duration)}
      aria-valuenow={currentFrame}
      aria-valuetext={`Frame ${currentFrame}, ${(time / 1000).toFixed(2)} seconds`}
      aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight Home End"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        playback.pause();
        seekFromPointer(event);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) seekFromPointer(event);
      }}
      onKeyDown={onKeyDown}
      className={`${TIME_AREA} cursor-ew-resize touch-none select-none focus-visible:outline-offset-0`}
    >
      {scale.frames.map((frame) => {
        const footage = frame % FOOTAGE_EVERY_FRAMES === 0;
        const showLabel =
          footage &&
          frame < scale.totalFrames &&
          Math.abs(frame - currentFrame) > FLAG_CLEARANCE_FRAMES;
        return (
          <span
            key={frame}
            aria-hidden
            className={`absolute bottom-0 w-px ${footage ? "h-3 bg-ink-soft" : "h-1.5 bg-rule-strong/60"}`}
            style={{ left: scale.framePct(frame) }}
          >
            {showLabel && (
              <span className="absolute -top-5 left-1 font-mono text-label whitespace-nowrap">
                f{frame}
                <span className="text-ink-soft"> · {(frame / DISPLAY_FPS).toFixed(1)}s</span>
              </span>
            )}
          </span>
        );
      })}
      <span
        aria-hidden
        className="absolute top-1 z-10 -translate-x-1/2 rounded-control bg-time px-1.5 font-mono text-label text-surface"
        style={{ left: scale.pct(time) }}
      >
        f{currentFrame}
      </span>
    </div>
  );
}

let dragCount = 0;

/** Named points in time. Drag to move, double-click to rename, Delete removes the selected one. */
function MarkerLane({ markers, scale }: { markers: Marker[]; scale: Scale }) {
  const snapping = useSessionStore((state) => state.snapping);
  const setSnapping = useSessionStore((state) => state.setSnapping);
  const selectedMarkerId = useSessionStore((state) => state.selectedMarkerId);
  const selectMarker = useSessionStore((state) => state.selectMarker);
  const [editing, setEditing] = useState<string | null>(null);
  const drag = useRef<{ id: string; coalesce: string; moved: boolean } | null>(null);

  return (
    <div className="flex h-7 shrink-0 border-b border-rule bg-surface">
      <div
        className={`${LABEL_COLUMN} flex shrink-0 items-center gap-1 border-r border-rule pr-2 pl-4`}
      >
        <span className="label-caps">Markers</span>
        <button
          type="button"
          onClick={addMarkerAtPlayhead}
          aria-label="Add marker at the playhead"
          aria-keyshortcuts="M"
          title="Add marker at the playhead (M)"
          className="ml-auto grid size-6 place-items-center rounded-control text-ink transition-colors hover:bg-row-hover"
        >
          <Flag size={13} strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setSnapping(!snapping)}
          aria-label="Snapping"
          aria-pressed={snapping}
          title={
            snapping
              ? "Snapping on: drags snap to the playhead, markers, keys and footage lines"
              : "Snapping off"
          }
          className={`grid size-6 place-items-center rounded-control transition-colors hover:bg-row-hover ${
            snapping ? "text-accent ring-1 ring-accent ring-inset" : "text-ink"
          }`}
        >
          <Magnet size={13} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <div className={TIME_AREA} data-marker-area>
        {markers.map((marker) => {
          const selected = marker.id === selectedMarkerId;
          return (
            <div
              key={marker.id}
              className="absolute inset-y-0 flex items-center"
              style={{ left: scale.pct(marker.t) }}
            >
              {editing === marker.id ? (
                <input
                  autoFocus
                  defaultValue={marker.label}
                  aria-label="Marker name"
                  maxLength={40}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") setEditing(null);
                  }}
                  onBlur={(event) => {
                    if (editing === marker.id) {
                      documentStore
                        .getState()
                        .change(
                          "Rename marker",
                          renameMarker(marker.id, event.currentTarget.value),
                        );
                    }
                    setEditing(null);
                  }}
                  className="h-5 w-32 rounded-control border border-accent bg-raised px-1 text-label outline-none"
                />
              ) : (
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Marker ${marker.label} at frame ${msToFrame(marker.t)}`}
                  title="Drag to move · double-click to rename · Delete removes it"
                  onPointerDown={(event) => {
                    if (event.button !== 0) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    selectMarker(marker.id);
                    drag.current = {
                      id: marker.id,
                      coalesce: `marker-${++dragCount}`,
                      moved: false,
                    };
                  }}
                  onPointerMove={(event) => {
                    const current = drag.current;
                    if (!current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                    const area = event.currentTarget.closest("[data-marker-area]")!;
                    const snapped = snapDrag(
                      timeAt(event.clientX, area, scale.totalFrames),
                      area,
                      scale,
                      {
                        markerId: marker.id,
                      },
                    );
                    useDragUi.setState({ snapGuide: snapped.snappedTo });
                    if (snapped.t === marker.t) return;
                    current.moved = true;
                    documentStore
                      .getState()
                      .change("Move marker", moveMarker(marker.id, snapped.t), {
                        coalesceKey: current.coalesce,
                      });
                  }}
                  onPointerUp={() => {
                    drag.current = null;
                    useDragUi.setState({ snapGuide: null });
                  }}
                  onDoubleClick={() => setEditing(marker.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") setEditing(marker.id);
                  }}
                  className={`flex h-5 -translate-x-px cursor-grab items-center gap-1 rounded-r-control border-l px-1.5 text-label font-semibold whitespace-nowrap active:cursor-grabbing ${
                    selected
                      ? "border-accent bg-accent-tint text-accent ring-1 ring-accent ring-inset"
                      : "border-ink bg-row-hover text-ink"
                  }`}
                >
                  {marker.label}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The scrolling track area. A click on empty time moves the playhead; a drag draws a box that
 * selects every key inside it (Shift adds to the selection).
 */
function TrackArea({ scale, children }: { scale: Scale; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; additive: boolean; before: KeyRef[] } | null>(null);
  const marquee = useDragUi((state) => state.marquee);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    if (event.button !== 0 || !target.closest("[data-time-area]") || target.closest("[data-key]")) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = {
      x: event.clientX,
      y: event.clientY,
      additive: event.shiftKey,
      before: useSessionStore.getState().selectedKeys,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const origin = start.current;
    const container = ref.current;
    if (!origin || !container) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    if (!useDragUi.getState().marquee && Math.hypot(dx, dy) < CLICK_SLOP_PX) return;

    const box = {
      left: Math.min(origin.x, event.clientX),
      right: Math.max(origin.x, event.clientX),
      top: Math.min(origin.y, event.clientY),
      bottom: Math.max(origin.y, event.clientY),
    };
    const rect = container.getBoundingClientRect();
    useDragUi.setState({
      marquee: {
        left: box.left - rect.left + container.scrollLeft,
        top: box.top - rect.top + container.scrollTop,
        width: box.right - box.left,
        height: box.bottom - box.top,
      },
    });

    const hits: { key: KeyRef; element: string }[] = [];
    for (const node of container.querySelectorAll<HTMLElement>("[data-key]")) {
      const r = node.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (cx >= box.left && cx <= box.right && cy >= box.top && cy <= box.bottom) {
        hits.push({
          key: { trackId: node.dataset.track!, t: Number(node.dataset.t) },
          element: node.dataset.element!,
        });
      }
    }
    const keys = origin.additive
      ? [
          ...origin.before,
          ...hits.map((hit) => hit.key).filter((key) => !isKeySelected(origin.before, key)),
        ]
      : hits.map((hit) => hit.key);
    useSessionStore.getState().selectKeys(hits[0]?.element ?? null, keys);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const origin = start.current;
    start.current = null;
    if (!origin) return;
    if (useDragUi.getState().marquee) {
      useDragUi.setState({ marquee: null });
      return;
    }
    // A click on empty time: move the playhead there and drop the key selection.
    const area = (event.target as Element).closest("[data-time-area]");
    if (!area) return;
    playback.pause();
    playback.seek(timeAt(event.clientX, area, scale.totalFrames));
    if (!origin.additive) useSessionStore.getState().selectKeys(null, []);
  };

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="relative min-h-0 flex-1 touch-none overflow-y-auto"
    >
      {children}
      {marquee && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 border border-dashed border-accent bg-accent-tint/40"
          style={marquee}
        />
      )}
    </div>
  );
}

/** Where a drag snapped: a dashed accent line through the tracks while it holds. */
function SnapGuide({ scale }: { scale: Scale }) {
  const guide = useDragUi((state) => state.snapGuide);
  if (guide === null) return null;
  return (
    <span
      className="absolute inset-y-0 z-10 w-px border-l border-dashed border-accent"
      style={{ left: scale.pct(guide) }}
    />
  );
}

/** The time colour, reserved for the playhead. Its own component so only it re-renders during playback. */
function Playhead({ scale }: { scale: Scale }) {
  const time = usePlaybackStore((state) => state.time);
  return (
    <span
      aria-hidden
      className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-time"
      style={{ left: scale.pct(time) }}
    />
  );
}

function LayerTracks({
  element,
  tracks,
  scale,
}: {
  element: MotionElement;
  tracks: Track[];
  scale: Scale;
}) {
  const selected = useSessionStore((state) => state.selectedId === element.id);
  const select = useSessionStore((state) => state.select);
  const selectKey = useSessionStore((state) => state.selectKey);

  const addKeyAtPlayhead = (track: Track) => {
    const t = Math.round(usePlaybackStore.getState().time);
    documentStore.getState().change("Add keyframe", addKeyframe(track.id, t));
    selectKey(element.id, { trackId: track.id, t });
  };

  return (
    <div className="border-b border-rule">
      {tracks.map((track, index) => (
        <div key={track.id} className="flex h-7 border-t border-rule-faint first:border-t-0">
          <div
            className={`${LABEL_COLUMN} group relative flex shrink-0 items-center gap-2 border-r border-rule px-4`}
          >
            {index === 0 ? (
              <button
                type="button"
                onClick={() => select(element.id)}
                aria-pressed={selected}
                className={`flex min-w-0 items-center gap-2 font-semibold underline-offset-4 ${
                  selected ? "text-accent underline decoration-accent decoration-[1.5px]" : ""
                }`}
              >
                <ElementIcon type={element.type} />
                <span className="truncate" title={element.name}>
                  {element.name}
                </span>
              </button>
            ) : null}
            <span
              className="ml-auto shrink-0 text-ink-soft"
              title={
                track.stagger
                  ? `Staggered over the group's layers, ${track.stagger.each} ms apart`
                  : undefined
              }
            >
              {propertyLabel(track.property)}
              {track.stagger && <span className="font-mono"> ×{staggerCount(element.id)}</span>}
            </span>
            <span className="group-focus-within:invisible group-hover:invisible">
              <TrackValue track={track} />
            </span>
            <button
              type="button"
              onClick={() => addKeyAtPlayhead(track)}
              aria-label={`Add ${propertyLabel(track.property)} keyframe at the playhead`}
              title="Add keyframe at the playhead"
              className="absolute right-3 flex h-6 items-center gap-1 rounded-control border border-accent bg-raised px-1.5 text-label font-semibold text-accent opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
            >
              <Plus size={12} strokeWidth={2} aria-hidden />
              Key
            </button>
          </div>
          <div data-time-area className={`${TIME_AREA} cursor-crosshair`}>
            <div aria-hidden className="pointer-events-none absolute inset-0">
              {scale.frames.map((frame) => (
                <span
                  key={frame}
                  className={`absolute inset-y-0 w-px ${frame % FOOTAGE_EVERY_FRAMES === 0 ? "bg-rule-strong/55" : "bg-rule-faint"}`}
                  style={{ left: scale.framePct(frame) }}
                />
              ))}
            </div>
            <TrackMarks track={track} elementId={element.id} scale={scale} selected={selected} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** How many layers a staggered track on this group moves. */
function staggerCount(groupId: string) {
  return (
    documentStore.getState().project?.elements.filter((element) => element.parentId === groupId)
      .length ?? 0
  );
}

/** The track's value at the playhead, sampled live. */
function TrackValue({ track }: { track: Track }) {
  const time = usePlaybackStore((state) => state.time);
  const value = sampleTrack(track, time);
  const shown =
    typeof value === "number" ? Number(value.toFixed(track.property === "scale" ? 2 : 1)) : value;
  return (
    <span className="block w-14 text-right font-mono text-label">
      {formatValue(track.property, shown)}
    </span>
  );
}

type KeyDrag = {
  coalesce: string;
  /** The grabbed key's time when the drag began. */
  origin: number;
  /** Every selected key, at its time when the drag began. */
  keys: KeyRef[];
  /** The delta applied so far. */
  applied: number;
};

/**
 * Segments and keys. A key is a button: click selects it, Shift-click adds it to the selection,
 * and dragging moves every selected key together, frame by frame, snapping when snapping is on.
 * Each drag is one undo step, and no key passes an unselected neighbour.
 */
function TrackMarks({
  track,
  elementId,
  scale,
  selected,
}: {
  track: Track;
  elementId: string;
  scale: Scale;
  selected: boolean;
}) {
  const selectedKeys = useSessionStore((state) => state.selectedKeys);
  const keys = track.keyframes;
  const drag = useRef<KeyDrag | null>(null);

  return (
    <div className="pointer-events-none absolute inset-0">
      {keys.slice(0, -1).map((key, index) => {
        const next = keys[index + 1]!;
        return (
          <div
            key={index}
            aria-hidden
            className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink"
            style={{
              left: scale.pct(key.t),
              width: `calc(${scale.pct(next.t)} - ${scale.pct(key.t)})`,
            }}
          >
            <span className="absolute -top-3.5 left-2.5 font-mono text-label leading-none whitespace-nowrap text-ink-soft">
              {easeLabel(key.ease)}
            </span>
          </div>
        );
      })}
      {keys.map((key, index) => {
        const ref = { trackId: track.id, t: key.t };
        const isSelected = isKeySelected(selectedKeys, ref);
        return (
          <button
            // Index, not time: a key's time changes while it is dragged.
            key={index}
            type="button"
            data-key
            data-track={track.id}
            data-t={key.t}
            data-element={elementId}
            aria-label={`${propertyLabel(track.property)} keyframe at frame ${msToFrame(key.t)}`}
            aria-pressed={isSelected}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.stopPropagation();
              playback.pause();
              const session = useSessionStore.getState();
              if (event.shiftKey) {
                session.toggleKey(elementId, ref);
                drag.current = null;
                return;
              }
              if (!isKeySelected(session.selectedKeys, ref)) session.selectKey(elementId, ref);
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = {
                coalesce: `drag-${++dragCount}`,
                origin: key.t,
                keys: useSessionStore.getState().selectedKeys,
                applied: 0,
              };
            }}
            onPointerMove={(event) => {
              const current = drag.current;
              if (!current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
              const area = event.currentTarget.closest("[data-time-area]")!;
              const snapped = snapDrag(
                timeAt(event.clientX, area, scale.totalFrames),
                area,
                scale,
                {
                  keys: current.keys.map((k) => ({ ...k, t: k.t + current.applied })),
                },
              );
              const { project } = documentStore.getState();
              if (!project) return;
              // Clamp against where the keys are now, then express it from the drag's start.
              const moved = current.keys.map((k) => ({ ...k, t: k.t + current.applied }));
              const step = clampKeysDelta(
                project,
                moved,
                snapped.t - current.origin - current.applied,
              );
              useDragUi.setState({
                snapGuide:
                  snapped.snappedTo !== null &&
                  step === snapped.t - current.origin - current.applied
                    ? snapped.snappedTo
                    : null,
              });
              if (step === 0) return;
              documentStore.getState().change("Move keyframes", moveKeyframes(moved, step), {
                coalesceKey: current.coalesce,
              });
              current.applied += step;
              useSessionStore.getState().selectKeys(
                null,
                current.keys.map((k) => ({ ...k, t: k.t + current.applied })),
              );
            }}
            onPointerUp={() => {
              drag.current = null;
              useDragUi.setState({ snapGuide: null });
            }}
            className={`pointer-events-auto absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-[1.5px] border-accent active:cursor-grabbing ${
              selected || isSelected ? "bg-accent" : "bg-raised"
            } ${isSelected ? "ring-2 ring-accent ring-offset-2 ring-offset-raised" : ""}`}
            style={{ left: scale.pct(key.t) }}
          />
        );
      })}
    </div>
  );
}
