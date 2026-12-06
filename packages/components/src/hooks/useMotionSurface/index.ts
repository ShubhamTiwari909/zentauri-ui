import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export type SurfacePoint = { x: number; y: number };

export type MotionSurfaceStyle = CSSProperties & {
  [name: `--zui-${string}`]: string | number | undefined;
};

export const center: SurfacePoint = { x: 50, y: 50 };

export function clamp(value: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : 0;
}

export function pointerPoint(event: PointerEvent<HTMLElement>): SurfacePoint {
  const { left, top, width, height } =
    event.currentTarget.getBoundingClientRect();
  return {
    x: width ? clamp(((event.clientX - left) / width) * 100, 100) : 50,
    y: height ? clamp(((event.clientY - top) / height) * 100, 100) : 50,
  };
}

export function pointStyles({ x, y }: SurfacePoint) {
  return {
    "--motion-x": clamp(x, 100) + "%",
    "--motion-y": clamp(y, 100) + "%",
    "--motion-rotate-x": (50 - clamp(y, 100)) * 0.38 + "deg",
    "--motion-rotate-y": (clamp(x, 100) - 50) * 0.52 + "deg",
  } satisfies Record<string, string>;
}

export function usePointerSurface(point: SurfacePoint | undefined) {
  const root = useRef<HTMLDivElement>(null);
  const current = useRef<SurfacePoint>(point ?? center);
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    },
    [],
  );

  const move = useCallback((next: SurfacePoint) => {
    current.current = next;
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      for (const [name, value] of Object.entries(
        pointStyles(current.current),
      )) {
        root.current?.style.setProperty(name, value);
      }
    });
  }, []);

  useEffect(() => {
    if (point) move(point);
  }, [move, point]);

  return {
    ref: root,
    style: (point ? pointStyles(point) : undefined) as
      | CSSProperties
      | undefined,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) =>
      move(pointerPoint(event)),
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "touch" || event.buttons)
        move(pointerPoint(event));
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      const { x, y } = current.current;
      const steps: Partial<Record<string, SurfacePoint>> = {
        ArrowLeft: { x: x - 10, y },
        ArrowRight: { x: x + 10, y },
        ArrowUp: { x, y: y - 10 },
        ArrowDown: { x, y: y + 10 },
        Home: center,
      };
      const next = steps[event.key];
      if (!next || !Object.hasOwn(steps, event.key)) return;
      event.preventDefault();
      move({ x: clamp(next.x, 100), y: clamp(next.y, 100) });
    },
  };
}

export function useScrollProgress(
  progress: number | undefined,
  scrollRef: { readonly current: HTMLElement | null } | undefined,
  onProgressChange: ((progress: number) => void) | undefined,
) {
  const [observed, setObserved] = useState(0);
  const callback = useRef(onProgressChange);
  useEffect(() => {
    callback.current = onProgressChange;
  }, [onProgressChange]);

  useEffect(() => {
    const target = scrollRef?.current;
    if (!target) return;
    let frame: number | null = null;
    let last: number | undefined;

    function read(element: HTMLElement) {
      frame = null;
      const extent = element.scrollHeight - element.clientHeight;
      const next = extent > 0 ? clamp(element.scrollTop / extent, 1) : 0;
      if (next === last) return;
      last = next;
      setObserved(next);
      callback.current?.(next);
    }

    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(() => read(target));
    };
    read(target);
    target.addEventListener("scroll", schedule, { passive: true });
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);
    resize?.observe(target);
    for (const child of target.children) resize?.observe(child);
    const mutation =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => {
            resize?.disconnect();
            resize?.observe(target);
            for (const child of target.children) resize?.observe(child);
            schedule();
          });
    mutation?.observe(target, { childList: true });

    return () => {
      target.removeEventListener("scroll", schedule);
      resize?.disconnect();
      mutation?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [scrollRef]);

  return clamp(progress ?? (scrollRef ? observed : 0), 1);
}

export function motionAllowed() {
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
