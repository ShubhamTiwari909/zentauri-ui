import { World } from "./depth/World";
import { useDepth } from "./depth/useDepth";
import {
  childrenOf,
  isInView,
  PATH_DASH_OFFSET,
  pinProgress,
  pathAttributes,
  RENDER_DEFAULTS,
  resolveForPlayback,
  withoutHidden,
  sampleProject,
  scrollProgress,
  type ElementValues,
  type MotionElement,
  type Project,
} from "@motion-studio/core";
import { ArrowDown, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animatedStyle } from "../lib/animated-style";
import { imageFit } from "../lib/image-fit";
import { staticStyle } from "../lib/static-style";
import { useSessionStore } from "../state/session-store";
import { tryRuntime, useTryStore } from "../state/try-runtime";
import { CanvasModeSwitch } from "./CanvasModeSwitch";
import { TryButton } from "./behavior/TryButton";
import { TextContent } from "./TextContent";

const PADDING = 48;

const svgProps = (attributes: [string, string][]) =>
  Object.fromEntries(
    attributes.map(([name, value]) => [
      name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()),
      value,
    ]),
  );

type Handlers = {
  hover: Map<string, string[]>;
  click: Map<string, { id: string; action: "toggle" | "restart" }[]>;
};

/** One layer as visitors will see it, with the hover and click its triggers listen for. */
function TryNode({
  project,
  element,
  sampled,
  handlers,
}: {
  project: Project;
  element: MotionElement;
  sampled: Map<string, ElementValues>;
  handlers: Handlers;
}) {
  const animated = useDepth(project, element, animatedStyle(sampled.get(element.id)));
  if (element.behavior)
    return (
      <TryButton
        element={element}
        behavior={element.behavior}
        tilt={project.depth?.layers.find((l) => l.id === element.id)?.tiltDeg}
        live={handlers !== passive}
        style={{ ...staticStyle(element, project), ...animated }}
      />
    );
  const hovers = handlers.hover.get(element.id);
  const clicks = handlers.click.get(element.id);
  const press = () =>
    clicks?.forEach(({ id, action }) =>
      action === "restart" ? tryRuntime.replay(id) : tryRuntime.toggle(id),
    );
  return (
    <div
      data-try-id={element.id}
      style={{
        ...staticStyle(element, project),
        ...animated,
        ...(clicks && { cursor: "pointer" }),
      }}
      {...(hovers && {
        onPointerEnter: () => hovers.forEach((id) => tryRuntime.forward(id)),
        onPointerLeave: () => hovers.forEach((id) => tryRuntime.back(id)),
      })}
      {...(clicks && {
        role: "button",
        tabIndex: 0,
        "aria-label": element.name,
        onClick: press,
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          press();
        },
      })}
    >
      {element.type === "text" && (
        <TextContent
          project={project}
          element={element}
          sampled={sampled}
          idAttribute="data-try-id"
        />
      )}
      {element.type === "image" && (
        <img
          src={element.src}
          alt={element.alt}
          className="size-full"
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
                typeof sampled.get(element.id)?.shape === "string"
                  ? { ...element, d: sampled.get(element.id)!.shape as string }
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
          <TryNode
            key={child.id}
            project={project}
            element={child}
            sampled={sampled}
            handlers={handlers}
          />
        ))}
    </div>
  );
}

/**
 * Try mode: the artboard as a live page. Load animations play, hovering and clicking play their
 * timelines, and the well scrolls like a window, so scroll and in-view timelines play too. Every
 * timeline keeps its own clock (state/try-runtime). Nothing can be edited here; Esc goes back.
 */
export function TryCanvas({ project }: { project: Project }) {
  // Try mode runs the page as it exports: hidden layers are left out (schema v7).
  const resolved = useMemo(() => resolveForPlayback(withoutHidden(project).project), [project]);
  const times = useTryStore((state) => state.times);
  const sampled = useMemo(() => sampleProject(resolved, 0, { times }), [resolved, times]);
  const setTrying = useSessionStore((state) => state.setTrying);
  const wellRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  const seen = useRef(new Set<string>());
  const { width, height } = project.project;

  const scrolls = resolved.timelines.some(
    (t) => t.trigger.type === "scroll" || t.trigger.type === "view" || t.trigger.type === "pin",
  );
  const pin = resolved.timelines.find((t) => t.trigger.type === "pin");
  const pinLength = pin?.trigger.type === "pin" ? pin.trigger.length : null;
  const pinRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(0);
  const handlers = useMemo<Handlers>(() => {
    const hover = new Map<string, string[]>();
    const click = new Map<string, { id: string; action: "toggle" | "restart" }[]>();
    for (const timeline of resolved.timelines) {
      const trigger = timeline.trigger;
      if (trigger.type === "hover")
        hover.set(trigger.target, [...(hover.get(trigger.target) ?? []), timeline.id]);
      if (trigger.type === "click")
        click.set(trigger.target, [
          ...(click.get(trigger.target) ?? []),
          { id: timeline.id, action: trigger.action },
        ]);
    }
    return { hover, click };
  }, [resolved]);

  useEffect(() => {
    tryRuntime.start(resolved);
    seen.current.clear();
    return () => tryRuntime.stop();
  }, [resolved]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && !event.defaultPrevented && setTrying(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setTrying]);

  useLayoutEffect(() => {
    const well = wellRef.current;
    if (!well) return;
    const fit = () => {
      setViewport(well.clientHeight);
      const available = { w: well.clientWidth - PADDING * 2, h: well.clientHeight - PADDING * 2 };
      setZoom(Math.max(0.05, Math.min(available.w / width, available.h / height, 1)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(well);
    return () => observer.disconnect();
  }, [width, height]);

  /** Scroll and in-view timelines, measured in the well as a page's would be in its window. */
  const measure = useCallback(() => {
    const well = wellRef.current;
    const artboard = artboardRef.current;
    if (!well || !artboard) return;
    const box = well.getBoundingClientRect();
    const viewport = box.height;
    for (const timeline of resolved.timelines) {
      const trigger = timeline.trigger;
      // A pinned timeline follows its section's scroll, as in an export.
      if (trigger.type === "pin") {
        const section = pinRef.current?.getBoundingClientRect();
        if (section) {
          const where = { top: section.top - box.top, height: section.height };
          tryRuntime.set(
            timeline.id,
            pinProgress(where, viewport) * tryRuntime.durationOf(timeline.id),
          );
        }
        continue;
      }
      if (trigger.type !== "scroll" && trigger.type !== "view") continue;
      const node = artboard.querySelector(`[data-try-id="${CSS.escape(trigger.target)}"]`);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      const where = { top: rect.top - box.top, height: rect.height };
      if (trigger.type === "scroll") {
        tryRuntime.set(
          timeline.id,
          scrollProgress(trigger, where, viewport) * tryRuntime.durationOf(timeline.id),
        );
      } else if (isInView(trigger.inset, where, viewport)) {
        if (!(trigger.once && seen.current.has(timeline.id))) tryRuntime.forward(timeline.id);
        seen.current.add(timeline.id);
      } else if (!trigger.once) {
        tryRuntime.back(timeline.id);
      }
    }
  }, [resolved]);

  useLayoutEffect(measure, [measure, zoom]);

  return (
    <section aria-label="Canvas" className="relative min-h-0 overflow-hidden bg-well">
      <div
        ref={wellRef}
        data-try-well
        onScroll={measure}
        className={`absolute inset-0 ${scrolls ? "overflow-y-auto" : "overflow-hidden"}`}
      >
        {/* A scrolling page gets a window's height of room above and below, as exports do. */}
        <div
          className={
            scrolls ? "relative grid justify-items-center" : "grid h-full place-items-center"
          }
          style={scrolls ? { paddingBlock: viewport } : undefined}
        >
          {scrolls && (
            // The room above would look like an empty canvas: say where the animation is.
            <div
              className="absolute inset-x-0 top-0 flex flex-col items-center justify-center gap-3 text-center"
              style={{ height: viewport }}
            >
              <p className="max-w-[28rem] text-ink-soft">
                The animation is further down the page, so its scroll and in-view timelines have
                room to start. Scroll down to reach it.
              </p>
              <button
                type="button"
                onClick={() =>
                  pinRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                }
                className="flex h-7 items-center gap-1.5 rounded-control border border-rule bg-surface px-2 text-label font-semibold text-ink transition-colors hover:bg-row-hover"
              >
                <ArrowDown size={12} strokeWidth={1.75} aria-hidden />
                Scroll to the animation
              </button>
            </div>
          )}
          {/* A pinned stage sticks to the top of the well inside a section the pin's length taller. */}
          <div
            ref={pinRef}
            style={pinLength === null ? undefined : { height: viewport * (1 + pinLength) }}
          >
            <div
              style={{
                width: width * zoom,
                height: height * zoom,
                ...(pinLength !== null && { position: "sticky", top: 0 }),
              }}
            >
              <div
                ref={artboardRef}
                aria-label="Artboard, live"
                className="relative origin-top-left overflow-hidden bg-white shadow-[0_1px_2px_rgb(0_0_0/0.4),0_12px_32px_-8px_rgb(0_0_0/0.55)]"
                style={{
                  width,
                  height,
                  transform: `scale(${zoom})`,
                  fontFamily: RENDER_DEFAULTS.fontFamily,
                  lineHeight: RENDER_DEFAULTS.lineHeight,
                }}
              >
                <World project={resolved} time={times.$depth ?? 0}>
                  {childrenOf(resolved, undefined).map((element) => (
                    <TryNode
                      key={element.id}
                      project={resolved}
                      element={element}
                      sampled={sampled}
                      handlers={handlers}
                    />
                  ))}
                </World>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <CanvasModeSwitch />
        <button
          type="button"
          onClick={() => tryRuntime.replayLoad(resolved)}
          className="flex h-7 items-center gap-1.5 rounded-control border border-rule bg-surface px-2 text-label font-semibold text-ink transition-colors hover:bg-row-hover"
        >
          <RotateCcw size={12} strokeWidth={1.75} aria-hidden />
          Replay load
        </button>
      </div>
      <p className="pointer-events-none absolute right-3 bottom-3 rounded-control border border-rule bg-surface px-2 py-1 text-label text-ink-soft">
        Hover, click{scrolls ? " and scroll" : ""} as a visitor would. Esc goes back to editing.
      </p>
    </section>
  );
}

const passive: Handlers = { hover: new Map(), click: new Map() };

/** The same artboard as Try mode with an independent clock and no input handlers. */
export function PreviewFrame({
  project,
  time,
  active,
}: {
  project: Project;
  time: number;
  active: string;
}) {
  const resolved = useMemo(() => resolveForPlayback(withoutHidden(project).project), [project]);
  const sampled = sampleProject(resolved, time, { active });
  const { width, height } = project.project;
  const host = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0);
  useLayoutEffect(() => {
    const node = host.current!;
    const fit = () => setZoom(Math.min(node.clientWidth / width, node.clientHeight / height));
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    fit();
    return () => observer.disconnect();
  }, [width, height]);
  return (
    <div
      ref={host}
      className="grid h-full min-h-0 place-items-center overflow-hidden bg-raised"
      aria-hidden
    >
      <div style={{ width: width * zoom, height: height * zoom }}>
        <div
          className="relative origin-top-left overflow-hidden bg-white"
          style={{
            width,
            height,
            transform: `scale(${zoom})`,
            fontFamily: RENDER_DEFAULTS.fontFamily,
            lineHeight: RENDER_DEFAULTS.lineHeight,
          }}
        >
          <World project={resolved} time={time}>
            {childrenOf(resolved, undefined).map((element) => (
              <TryNode
                key={element.id}
                project={resolved}
                element={element}
                sampled={sampled}
                handlers={passive}
              />
            ))}
          </World>
        </div>
      </div>
    </div>
  );
}
