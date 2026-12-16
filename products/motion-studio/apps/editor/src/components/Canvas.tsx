import { World } from "./depth/World";
import { useDepth } from "./depth/useDepth";
import {
  ancestorsOf,
  childrenOf,
  isHidden,
  isLocked,
  isSplit,
  PATH_DASH_OFFSET,
  pathAttributes,
  RENDER_DEFAULTS,
  resolveForPlayback,
  sampleProject,
  type ElementValues,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import { memo, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { create } from "zustand";
import { animatedStyle } from "../lib/animated-style";
import { imageFit } from "../lib/image-fit";
import { staticStyle } from "../lib/static-style";
import { resizeFrame, rotate, snapValue, spanLines, type Frame, type Vec } from "../lib/geometry";
import { activeTimeline } from "../lib/project";
import { documentStore } from "../state/document-store";
import { moveElements, setFrame } from "../state/layout-edits";
import { attachDomPreview, isDomEngine, usePlaybackStore } from "../state/playback-store";
import { useSessionStore } from "../state/session-store";
import { CanvasModeSwitch } from "./CanvasModeSwitch";
import { openLayerMenu } from "../state/layer-menu";
import { TextContent } from "./TextContent";
import { TryCanvas } from "./TryCanvas";

const PADDING = 48;
/** Snap within this many screen pixels. */
const SNAP_PX = 6;
const CLICK_SLOP_PX = 3;
const HANDLE_PX = 9;

/** Transient canvas feedback: alignment guides (artboard coordinates) and the box-select rectangle. */
const useCanvasUi = create<{
  guides: { x: number[]; y: number[] };
  marquee: { left: number; top: number; width: number; height: number } | null;
}>(() => ({ guides: { x: [], y: [] }, marquee: null }));

/** The rendered rotation and scale an element inherits from its groups, and its own. */
function transformsOf(project: Project, sampled: Map<string, ElementValues> | null, id: string) {
  const own = sampled?.get(id);
  let ancestorsRotation = 0;
  let ancestorsScale = 1;
  for (const group of ancestorsOf(project, id)) {
    const values = sampled?.get(group.id);
    ancestorsRotation += typeof values?.rotate === "number" ? values.rotate : 0;
    ancestorsScale *= typeof values?.scale === "number" ? values.scale : 1;
  }
  return {
    ancestorsRotation,
    ancestorsScale,
    rotation: typeof own?.rotate === "number" ? own.rotate : 0,
    scale: typeof own?.scale === "number" ? own.scale : 1,
  };
}

/**
 * Which layer a click picks: the outermost group, unless the selection is already inside that
 * group (then the layer at that level). Drilling deeper is a double-click.
 */
function pickTarget(project: Project, elementId: string, selectedIds: string[], drill: boolean) {
  const chain = [...ancestorsOf(project, elementId)]
    .reverse()
    .map((e) => e.id)
    .concat(elementId);
  const selectedAt = chain.findIndex((id) => selectedIds.includes(id));
  if (drill) return chain[Math.min(chain.length - 1, selectedAt + 1)]!;
  if (selectedAt !== -1) return chain[selectedAt]!;
  // Working inside a group already (a sibling is selected)? Stay at that level.
  const parents = new Set(
    project.elements.filter((e) => selectedIds.includes(e.id)).map((e) => e.parentId),
  );
  const level = chain.findIndex((id) =>
    parents.has(project.elements.find((e) => e.id === id)?.parentId),
  );
  return chain[level === -1 ? 0 : level]!;
}

type Drag =
  | {
      kind: "move";
      start: Vec;
      originals: Map<string, Frame>;
      applied: Map<string, Vec>;
      coalesce: string;
      moved: boolean;
    }
  | {
      kind: "resize";
      id: string;
      handle: Vec;
      start: Vec;
      original: Frame;
      coalesce: string;
    }
  | { kind: "rotate"; id: string; center: Vec; original: Frame; offset: number; coalesce: string }
  | { kind: "marquee"; start: Vec; additive: boolean; before: string[] };

let dragCount = 0;

/** SVG attributes as React props: stroke-width → strokeWidth. */
const svgProps = (attributes: [string, string][]) =>
  Object.fromEntries(
    attributes.map(([name, value]) => [
      name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
      value,
    ]),
  );

/**
 * The artboard, scaled to fit, drawn at the playhead. With the Reference preview, layers can be
 * edited directly: drag to move (snapping to the artboard and other layers), handles to resize,
 * the top handle to rotate, and a drag on empty space to box-select. GSAP and Motion previews
 * animate the same nodes themselves, so the canvas is for viewing then.
 */
export function Canvas({ project }: { project: Project }) {
  const trying = useSessionStore((state) => state.trying);
  return trying ? <TryCanvas project={project} /> : <EditCanvas project={project} />;
}

function EditCanvas({ project }: { project: Project }) {
  const wellRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  const selectedIds = useSessionStore((state) => state.selectedIds);
  const { width, height } = project.project;
  const engine = usePlaybackStore((state) => state.engine);
  const editable = engine === "reference";
  // With GSAP or Motion selected, that engine animates these nodes itself, so React draws base
  // styles only and doesn't re-render on every frame.
  const time = usePlaybackStore((state) => (state.engine === "reference" ? state.time : 0));
  const activeId = useSessionStore((state) => state.activeTimelineId);
  const active = activeTimeline(project, activeId)?.id;
  const resolved = useMemo(() => resolveForPlayback(project), [project]);
  const sampled = useMemo(
    () => (editable ? sampleProject(resolved, time, { active }) : null),
    [editable, resolved, time, active],
  );
  const drag = useRef<Drag | null>(null);
  const marquee = useCanvasUi((state) => state.marquee);

  useLayoutEffect(() => {
    if (!isDomEngine(engine)) return;
    attachDomPreview(
      (id) => artboardRef.current?.querySelector(`[data-canvas-id="${CSS.escape(id)}"]`) ?? null,
    );
  }, [engine, project, active]);

  useLayoutEffect(() => {
    const well = wellRef.current;
    if (!well) return;
    const fit = () => {
      const available = { w: well.clientWidth - PADDING * 2, h: well.clientHeight - PADDING * 2 };
      setZoom(Math.max(0.05, Math.min(available.w / width, available.h / height, 1)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(well);
    return () => observer.disconnect();
  }, [width, height]);

  /** Pointer position in artboard units. */
  const toArtboard = (event: { clientX: number; clientY: number }): Vec => {
    const rect = artboardRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom };
  };

  const startMove = (event: PointerEvent, selected: string[]) => {
    // Locked layers stay put even when selected from the layers panel (schema v7).
    const ids = selected.filter((id) => !isLocked(project, id));
    const originals = new Map<string, Frame>();
    for (const id of ids) {
      const element = project.elements.find((e) => e.id === id);
      if (element) originals.set(id, { ...element.frame });
    }
    drag.current = {
      kind: "move",
      start: { x: event.clientX, y: event.clientY },
      originals,
      applied: new Map(ids.map((id) => [id, { x: 0, y: 0 }])),
      coalesce: `canvas-${++dragCount}`,
      moved: false,
    };
  };

  const onElementPointerDown = (event: PointerEvent, element: MotionElement) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const session = useSessionStore.getState();
    const target = pickTarget(project, element.id, session.selectedIds, event.detail >= 2);
    if (event.shiftKey) {
      session.toggleSelected(target);
      return;
    }
    if (!session.selectedIds.includes(target) || event.detail >= 2) session.select(target);
    if (!editable) return;
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    startMove(event, useSessionStore.getState().selectedIds);
  };

  /** Right-click selects the layer a click would, then opens the layer menu there. */
  const onElementContextMenu = (event: React.MouseEvent, element: MotionElement) => {
    event.preventDefault();
    event.stopPropagation();
    const session = useSessionStore.getState();
    const target = pickTarget(project, element.id, session.selectedIds, false);
    if (!session.selectedIds.includes(target)) session.select(target);
    openLayerMenu(event.clientX, event.clientY, event.currentTarget as HTMLElement);
  };

  const onBackgroundPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    drag.current = {
      kind: "marquee",
      start: toArtboard(event),
      additive: event.shiftKey,
      before: useSessionStore.getState().selectedIds,
    };
  };

  const onHandlePointerDown = (
    event: PointerEvent,
    element: MotionElement,
    handle: Vec | "rotate",
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    const coalesce = `canvas-${++dragCount}`;
    if (handle === "rotate") {
      const box = (event.currentTarget as Element)
        .closest("[data-overlay]")!
        .getBoundingClientRect();
      const t = transformsOf(project, sampled, element.id);
      drag.current = {
        kind: "rotate",
        id: element.id,
        center: { x: box.left + box.width / 2, y: box.top + box.height / 2 },
        original: { ...element.frame },
        // The rotate track's contribution on top of the static rotation, at the playhead.
        offset: t.rotation - (element.frame.rotation ?? 0) + t.ancestorsRotation,
        coalesce,
      };
    } else {
      drag.current = {
        kind: "resize",
        id: element.id,
        handle,
        start: { x: event.clientX, y: event.clientY },
        original: { ...element.frame },
        coalesce,
      };
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    const current = drag.current;
    if (!current) return;
    const { change } = documentStore.getState();

    if (current.kind === "marquee") {
      const point = toArtboard(event);
      const box = {
        left: Math.min(current.start.x, point.x),
        top: Math.min(current.start.y, point.y),
        width: Math.abs(point.x - current.start.x),
        height: Math.abs(point.y - current.start.y),
      };
      if (
        !useCanvasUi.getState().marquee &&
        Math.hypot(box.width, box.height) * zoom < CLICK_SLOP_PX
      )
        return;
      useCanvasUi.setState({ marquee: box });
      // Top-level layers whose frame overlaps the box, except locked and hidden ones.
      const hits = childrenOf(project, undefined)
        .filter(
          (e) =>
            !e.locked &&
            !e.hidden &&
            e.frame.x < box.left + box.width &&
            e.frame.x + e.frame.width > box.left &&
            e.frame.y < box.top + box.height &&
            e.frame.y + e.frame.height > box.top,
        )
        .map((e) => e.id);
      useSessionStore
        .getState()
        .selectMany(current.additive ? [...new Set([...current.before, ...hits])] : hits);
      return;
    }

    if (current.kind === "move") {
      const screen = { x: event.clientX - current.start.x, y: event.clientY - current.start.y };
      if (!current.moved && Math.hypot(screen.x, screen.y) < CLICK_SLOP_PX) return;
      current.moved = true;
      let delta = { x: screen.x / zoom, y: screen.y / zoom };
      const ids = [...current.originals.keys()];
      const first = project.elements.find((e) => e.id === ids[0]);
      const topLevel = ids.every((id) => !project.elements.find((e) => e.id === id)?.parentId);

      // Snap the moving bounds to the artboard and to layers that aren't moving (top level only).
      let guides: { x: number[]; y: number[] } = { x: [], y: [] };
      if (topLevel && !event.altKey) {
        const frames = [...current.originals.values()];
        const left = Math.min(...frames.map((f) => f.x)) + delta.x;
        const top = Math.min(...frames.map((f) => f.y)) + delta.y;
        const right = Math.max(...frames.map((f) => f.x + f.width)) + delta.x;
        const bottom = Math.max(...frames.map((f) => f.y + f.height)) + delta.y;
        const others = childrenOf(project, undefined).filter((e) => !current.originals.has(e.id));
        const xTargets = [
          0,
          width / 2,
          width,
          ...others.flatMap((e) => spanLines(e.frame.x, e.frame.width)),
        ];
        const yTargets = [
          0,
          height / 2,
          height,
          ...others.flatMap((e) => spanLines(e.frame.y, e.frame.height)),
        ];
        const threshold = SNAP_PX / zoom;
        let bestX: { line: number; shift: number } | null = null;
        for (const edge of spanLines(left, right - left)) {
          const hit = snapValue(edge, xTargets, threshold);
          if (hit !== null && (!bestX || Math.abs(hit - edge) < Math.abs(bestX.shift)))
            bestX = { line: hit, shift: hit - edge };
        }
        let bestY: { line: number; shift: number } | null = null;
        for (const edge of spanLines(top, bottom - top)) {
          const hit = snapValue(edge, yTargets, threshold);
          if (hit !== null && (!bestY || Math.abs(hit - edge) < Math.abs(bestY.shift)))
            bestY = { line: hit, shift: hit - edge };
        }
        if (bestX) delta = { ...delta, x: delta.x + bestX.shift };
        if (bestY) delta = { ...delta, y: delta.y + bestY.shift };
        guides = { x: bestX ? [bestX.line] : [], y: bestY ? [bestY.line] : [] };
      }
      useCanvasUi.setState({ guides });

      const moves: { id: string; dx: number; dy: number }[] = [];
      for (const id of ids) {
        // Inside a rotated or scaled group, screen travel maps into the group's own axes.
        const t = transformsOf(project, sampled, id);
        const local = rotate(
          { x: delta.x / t.ancestorsScale, y: delta.y / t.ancestorsScale },
          -t.ancestorsRotation,
        );
        const original = current.originals.get(id)!;
        const applied = current.applied.get(id)!;
        const target = { x: Math.round(original.x + local.x), y: Math.round(original.y + local.y) };
        const current_ = { x: original.x + applied.x, y: original.y + applied.y };
        if (target.x !== current_.x || target.y !== current_.y) {
          moves.push({ id, dx: target.x - current_.x, dy: target.y - current_.y });
          current.applied.set(id, { x: target.x - original.x, y: target.y - original.y });
        }
      }
      if (moves.length > 0 && first)
        change("Move", moveElements(moves), { coalesceKey: current.coalesce });
      return;
    }

    if (current.kind === "resize") {
      const t = transformsOf(project, sampled, current.id);
      const screen = {
        x: (event.clientX - current.start.x) / zoom,
        y: (event.clientY - current.start.y) / zoom,
      };
      const inParent = rotate(
        { x: screen.x / t.ancestorsScale, y: screen.y / t.ancestorsScale },
        -t.ancestorsRotation,
      );
      const local = rotate({ x: inParent.x / t.scale, y: inParent.y / t.scale }, -t.rotation);
      const next = resizeFrame(
        current.original,
        current.handle,
        local,
        t.rotation,
        t.scale,
        event.shiftKey,
      );
      change("Resize", setFrame(current.id, next), { coalesceKey: current.coalesce });
      return;
    }

    if (current.kind === "rotate") {
      const angle =
        (Math.atan2(event.clientY - current.center.y, event.clientX - current.center.x) * 180) /
          Math.PI +
        90;
      let rotation = angle - current.offset;
      if (event.shiftKey) rotation = Math.round(rotation / 15) * 15;
      change("Rotate", setFrame(current.id, { ...current.original, rotation }), {
        coalesceKey: current.coalesce,
      });
    }
  };

  const onPointerUp = () => {
    const current = drag.current;
    drag.current = null;
    const drewBox = useCanvasUi.getState().marquee !== null;
    useCanvasUi.setState({ guides: { x: [], y: [] }, marquee: null });
    // A click on empty space (no box drawn) clears the selection, unless Shift was held.
    if (current?.kind === "marquee" && !drewBox && !current.additive) {
      useSessionStore.getState().select(null);
    }
  };

  const roots = childrenOf(project, undefined);

  return (
    <section
      aria-label="Canvas"
      className="relative min-h-0 touch-none overflow-hidden bg-well"
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div ref={wellRef} className="absolute inset-0" onPointerDown={onBackgroundPointerDown} />
      <div className="absolute top-3 left-3 z-10">
        <CanvasModeSwitch />
      </div>
      <div
        className="pointer-events-none absolute top-1/2 left-1/2"
        style={{ width: width * zoom, height: height * zoom, transform: "translate(-50%, -50%)" }}
      >
        <div
          ref={artboardRef}
          onPointerDown={onBackgroundPointerDown}
          className="pointer-events-auto relative origin-top-left overflow-hidden bg-white shadow-[0_1px_2px_rgb(0_0_0/0.4),0_12px_32px_-8px_rgb(0_0_0/0.55)]"
          style={{
            width,
            height,
            transform: `scale(${zoom})`,
            fontFamily: RENDER_DEFAULTS.fontFamily,
            lineHeight: RENDER_DEFAULTS.lineHeight,
          }}
        >
          <World project={project} time={time}>
            {roots.map((element) => (
              <LayerNode
                key={element.id}
                project={project}
                element={element}
                sampled={sampled}
                selectedIds={selectedIds}
                zoom={zoom}
                editable={editable}
                onElementPointerDown={onElementPointerDown}
                onElementContextMenu={onElementContextMenu}
                onHandlePointerDown={onHandlePointerDown}
              />
            ))}
          </World>
          {project.elements.length === 0 && (
            <p
              className="absolute inset-0 grid place-items-center text-center font-sans text-ink-soft"
              style={{ fontSize: 16 / zoom }}
            >
              Empty artboard. Add text or a shape from the Layers panel.
            </p>
          )}
          <Guides zoom={zoom} />
          {marquee && (
            <div
              aria-hidden
              className="pointer-events-none absolute border-accent bg-accent-tint/40"
              style={{ ...marquee, borderWidth: 1 / zoom, borderStyle: "dashed" }}
            />
          )}
        </div>
        <p className="absolute top-full left-0 mt-3 font-mono text-label text-ink-soft">
          {project.project.name} · {width} × {height} · {Math.round(zoom * 100)}%
          {!editable && " · switch the preview to Reference to edit on the canvas"}
        </p>
      </div>
    </section>
  );
}

/** Dashed accent alignment guides while a drag snaps. */
function Guides({ zoom }: { zoom: number }) {
  const guides = useCanvasUi((state) => state.guides);
  const line = { borderColor: "var(--color-accent)", borderStyle: "dashed" } as const;
  return (
    <>
      {guides.x.map((x) => (
        <span
          key={`x${x}`}
          aria-hidden
          className="pointer-events-none absolute inset-y-0"
          style={{ left: x, ...line, borderLeftWidth: 1 / zoom }}
        />
      ))}
      {guides.y.map((y) => (
        <span
          key={`y${y}`}
          aria-hidden
          className="pointer-events-none absolute inset-x-0"
          style={{ top: y, ...line, borderTopWidth: 1 / zoom }}
        />
      ))}
    </>
  );
}

type LayerProps = {
  project: Project;
  element: MotionElement;
  sampled: Map<string, ElementValues> | null;
  selectedIds: string[];
  zoom: number;
  editable: boolean;
  onElementPointerDown: (event: PointerEvent, element: MotionElement) => void;
  onElementContextMenu: (event: React.MouseEvent, element: MotionElement) => void;
  onHandlePointerDown: (
    event: PointerEvent,
    element: MotionElement,
    handle: Vec | "rotate",
  ) => void;
};

const HANDLES: Vec[] = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
];
const CURSORS: Record<string, string> = {
  "-1,-1": "nwse-resize",
  "1,1": "nwse-resize",
  "1,-1": "nesw-resize",
  "-1,1": "nesw-resize",
  "0,-1": "ns-resize",
  "0,1": "ns-resize",
  "-1,0": "ew-resize",
  "1,0": "ew-resize",
};

/**
 * One layer: the element (a group holds its children) and, when selected, its outline and
 * handles drawn as a sibling with the same box and transform, so they follow it exactly.
 * Memoised: editing one layer leaves the others' nodes alone.
 */
const LayerNode = memo(
  function LayerNode(props: LayerProps) {
    const { project, element, sampled, selectedIds, zoom, editable } = props;
    const values = sampled?.get(element.id);
    const animated = useDepth(project, element, animatedStyle(values));
    const selected = selectedIds.includes(element.id);
    const single = selected && selectedIds.length === 1;
    const t = selected ? transformsOf(project, sampled, element.id) : null;
    // Handles keep a constant on-screen size whatever the zoom and scale.
    const unit = t ? 1 / (zoom * t.scale * t.ancestorsScale) : 1;

    return (
      <>
        <div
          data-canvas-id={element.id}
          role="button"
          tabIndex={-1}
          aria-label={`Select ${element.name}`}
          aria-pressed={selected}
          onPointerDown={(event) => props.onElementPointerDown(event, element)}
          onContextMenu={(event) => props.onElementContextMenu(event, element)}
          className={editable ? "cursor-move" : "cursor-default"}
          style={{
            ...staticStyle(element, project),
            ...animated,
            // Hidden: not drawn. Locked: clicks pass through to what's behind. Both pass down
            // to a group's layers, as CSS inherits them.
            ...(element.hidden && { visibility: "hidden" }),
            ...(element.locked && { pointerEvents: "none" }),
          }}
        >
          {element.type === "text" && (
            <TextContent
              project={project}
              element={element}
              sampled={sampled}
              idAttribute="data-canvas-id"
            />
          )}
          {element.type === "image" && (
            <img
              src={element.src}
              alt={element.alt}
              className="pointer-events-none size-full"
              style={imageFit(element)}
              draggable={false}
            />
          )}
          {element.type === "path" && (
            <svg
              viewBox={element.viewBox.join(" ")}
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              overflow="visible"
              className="pointer-events-none block"
            >
              <path
                {...svgProps(
                  pathAttributes(
                    typeof values?.shape === "string"
                      ? { ...element, d: values.shape as string }
                      : element,
                    project.timelines.some((t) =>
                      t.tracks.some((k) => k.target === element.id && k.property === "strokeWidth"),
                    ),
                  ),
                )}
                style={{ strokeDashoffset: PATH_DASH_OFFSET }}
              />
            </svg>
          )}
          {element.type === "group" &&
            childrenOf(project, element.id).map((child) => (
              <LayerNode key={child.id} {...props} element={child} />
            ))}
        </div>
        {selected && (
          <div
            data-overlay
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              left: element.frame.x,
              top: element.frame.y,
              width: element.frame.width,
              height: element.frame.height,
              transform: animated.transform,
              visibility: animated.visibility,
              outline: `${1.5 * unit}px solid var(--color-accent)`,
              outlineOffset: `${2 * unit}px`,
            }}
          >
            {single &&
              editable &&
              !isLocked(project, element.id) &&
              !isHidden(project, element.id) && (
                <>
                  {HANDLES.map((handle) => (
                    <span
                      key={`${handle.x},${handle.y}`}
                      data-handle={`${handle.x},${handle.y}`}
                      onPointerDown={(event) => props.onHandlePointerDown(event, element, handle)}
                      className="pointer-events-auto absolute border-accent bg-raised"
                      style={{
                        width: HANDLE_PX * unit,
                        height: HANDLE_PX * unit,
                        borderWidth: 1.5 * unit,
                        borderStyle: "solid",
                        left: `calc(${(handle.x + 1) * 50}% - ${(HANDLE_PX * unit) / 2}px)`,
                        top: `calc(${(handle.y + 1) * 50}% - ${(HANDLE_PX * unit) / 2}px)`,
                        cursor: CURSORS[`${handle.x},${handle.y}`],
                      }}
                    />
                  ))}
                  <span
                    data-handle="rotate"
                    onPointerDown={(event) => props.onHandlePointerDown(event, element, "rotate")}
                    className="pointer-events-auto absolute rounded-full border-accent bg-accent"
                    style={{
                      width: HANDLE_PX * unit,
                      height: HANDLE_PX * unit,
                      borderWidth: 1.5 * unit,
                      borderStyle: "solid",
                      left: `calc(50% - ${(HANDLE_PX * unit) / 2}px)`,
                      top: -24 * unit - (HANDLE_PX * unit) / 2,
                      cursor: "grab",
                    }}
                    title="Drag to rotate · Shift snaps to 15°"
                  />
                  <span
                    aria-hidden
                    className="absolute bg-accent"
                    style={{
                      left: `calc(50% - ${0.75 * unit}px)`,
                      top: -24 * unit,
                      width: 1.5 * unit,
                      height: 24 * unit,
                    }}
                  />
                </>
              )}
          </div>
        )}
      </>
    );
  },
  (a, b) => {
    if (a.element !== b.element || a.zoom !== b.zoom || a.editable !== b.editable) return false;
    // A group renders its children, so it passes on any change they might need: a child's
    // selection or animated values. Each child still skips its own render when nothing of its
    // changed.
    if (
      a.element.type === "group" &&
      (a.project !== b.project || a.selectedIds !== b.selectedIds || a.sampled !== b.sampled)
    )
      return false;
    // A split text renders its letters or words, whose values change without its own.
    if (
      b.element.type === "text" &&
      (a.project !== b.project || a.sampled !== b.sampled) &&
      (isSplit(a.project, a.element) || isSplit(b.project, b.element))
    )
      return false;
    const wasSelected = a.selectedIds.includes(a.element.id);
    const isSelected = b.selectedIds.includes(b.element.id);
    if (wasSelected !== isSelected) return false;
    if (isSelected && (a.selectedIds.length === 1) !== (b.selectedIds.length === 1)) return false;
    if (isSelected && a.project !== b.project) return false;
    const before = a.sampled?.get(a.element.id);
    const after = b.sampled?.get(b.element.id);
    if (!before || !after) return before === after;
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of keys) {
      if (before[key as keyof ElementValues] !== after[key as keyof ElementValues]) return false;
    }
    return true;
  },
);
