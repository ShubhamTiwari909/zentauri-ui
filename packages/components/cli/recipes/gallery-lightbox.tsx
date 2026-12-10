"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import {
  LuChevronLeft,
  LuChevronRight,
  LuExpand,
  LuMaximize,
  LuMinus,
  LuPlus,
  LuX,
} from "react-icons/lu";
import {
  SharedLayoutGroup,
  SharedLayoutTransition,
} from "@zentauri-ui/zentauri-components/animations/shared-layout-transition";
import { usePanZoom } from "@zentauri-ui/zentauri-components/hooks/usePanZoom";
import { usePrefersReducedMotion } from "@zentauri-ui/zentauri-components/hooks/usePrefersReducedMotion";

const photos = [
  {
    id: "alpine",
    title: "Alpine ridgeline",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1280&q=85",
  },
  {
    id: "forest",
    title: "Forest canopy",
    url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1280&q=85",
  },
  {
    id: "woodland",
    title: "Woodland trail",
    url: "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1280&q=85",
  },
];

const offsets: Record<string, [number, number]> = {
  ArrowLeft: [24, 0],
  ArrowRight: [-24, 0],
  ArrowUp: [0, 24],
  ArrowDown: [0, -24],
};

function ViewerButton({
  label,
  children,
  onClick,
  disabled,
  autoFocus,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      autoFocus={autoFocus}
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) onClick();
      }}
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-zinc-200"
    >
      {children}
    </button>
  );
}

export default function GalleryLightbox() {
  const titleId = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const zoom = usePanZoom({ minScale: 1, maxScale: 3 });
  const reducedMotion = usePrefersReducedMotion();
  const active = selected === null ? null : photos[selected];
  const zoomed = zoom.transform.scale > 1;

  function zoomAtCenter(factor: number) {
    const view = viewport.current;
    if (view)
      zoom.zoomBy(factor, {
        x: view.clientWidth / 2,
        y: view.clientHeight / 2,
      });
  }

  function show(index: number) {
    if (index < 0 || index >= photos.length) return;
    drag.current = null;
    zoom.reset();
    setSelected(index);
  }

  return (
    <SharedLayoutGroup>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white text-start text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:border-white/10 dark:bg-slate-900 dark:text-slate-100"
            aria-haspopup="dialog"
            onClick={(event) => {
              opener.current = event.currentTarget;
              show(index);
              dialog.current?.showModal();
            }}
          >
            {selected === index ? (
              <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800" />
            ) : (
              <SharedLayoutTransition
                layoutId={photo.id}
                className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800"
              >
                <img
                  src={photo.url}
                  alt=""
                  className="size-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
                />
              </SharedLayoutTransition>
            )}
            <span className="flex min-h-11 items-center justify-between gap-2 px-3 text-sm font-medium">
              {photo.title}
              <LuExpand
                aria-hidden="true"
                className="size-4 shrink-0 text-slate-600 dark:text-slate-400"
              />
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto max-h-[calc(100dvh-1rem)] w-[min(calc(100%-1rem),68rem)] max-w-none overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm sm:max-h-[calc(100dvh-3rem)] sm:w-[min(calc(100%-3rem),68rem)]"
        onClose={() => {
          setSelected(null);
          drag.current = null;
          opener.current?.focus();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="grid max-h-[inherit] grid-rows-[auto_minmax(0,1fr)_auto]">
          <header className="flex min-w-0 items-center justify-between gap-3 border-b border-white/10 px-3 py-2 sm:px-5">
            <h3
              id={titleId}
              className="truncate text-base font-semibold tracking-tight"
            >
              {active?.title ?? "Photo viewer"}
            </h3>
            <ViewerButton
              label="Close viewer"
              autoFocus
              onClick={() => dialog.current?.close()}
            >
              <LuX aria-hidden="true" className="size-5" />
            </ViewerButton>
          </header>
          {active && (
            <div
              ref={viewport}
              tabIndex={0}
              role="region"
              aria-label="Image viewport. When zoomed in, drag or use arrow keys to pan."
              className={`min-h-0 overflow-hidden bg-black focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-300 ${zoomed ? "touch-none cursor-grab active:cursor-grabbing" : ""}`}
              onKeyDown={(event) => {
                const offset = offsets[event.key];
                if (!zoomed || !offset) return;
                event.preventDefault();
                zoom.panBy({ x: offset[0], y: offset[1] });
              }}
              onPointerDown={(event) => {
                if (!zoomed || !event.isPrimary || event.button !== 0) return;
                drag.current = {
                  pointerId: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const previous = drag.current;
                if (!previous || previous.pointerId !== event.pointerId) return;
                zoom.panBy({
                  x: event.clientX - previous.x,
                  y: event.clientY - previous.y,
                });
                drag.current = {
                  pointerId: event.pointerId,
                  x: event.clientX,
                  y: event.clientY,
                };
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
            >
              <SharedLayoutTransition
                key={active.id}
                layoutId={active.id}
                className={
                  reducedMotion
                    ? "transition-opacity duration-150 starting:opacity-0"
                    : undefined
                }
              >
                <img
                  src={active.url}
                  alt={active.title}
                  draggable={false}
                  className="h-[min(calc(100dvh-8rem),66dvh,42rem)] w-full select-none object-contain"
                  style={{
                    transformOrigin: "top left",
                    transform: `translate(${zoom.transform.x}px, ${zoom.transform.y}px) scale(${zoom.transform.scale})`,
                  }}
                />
              </SharedLayoutTransition>
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/10 px-2 py-1.5 sm:px-4">
            <div
              role="group"
              aria-label="Photo navigation"
              className="flex items-center gap-1 text-xs text-zinc-300"
            >
              <ViewerButton
                label="Previous image"
                disabled={selected === null || selected === 0}
                onClick={() => show((selected ?? 0) - 1)}
              >
                <LuChevronLeft aria-hidden="true" className="size-5" />
              </ViewerButton>
              <span
                aria-live="polite"
                className="min-w-12 text-center tabular-nums"
              >
                {(selected ?? 0) + 1} / {photos.length}
              </span>
              <ViewerButton
                label="Next image"
                disabled={selected === null || selected === photos.length - 1}
                onClick={() => show((selected ?? 0) + 1)}
              >
                <LuChevronRight aria-hidden="true" className="size-5" />
              </ViewerButton>
            </div>
            <div
              role="group"
              aria-label="Zoom controls"
              className="flex items-center gap-1"
            >
              <div className="flex items-center rounded-xl bg-white/[0.07]">
                <ViewerButton
                  label="Zoom out"
                  disabled={!zoomed}
                  onClick={() =>
                    zoom.transform.scale <= 1.25
                      ? zoom.reset()
                      : zoomAtCenter(0.8)
                  }
                >
                  <LuMinus aria-hidden="true" className="size-4" />
                </ViewerButton>
                <output
                  aria-label="Zoom level"
                  className="min-w-10 text-center text-xs font-medium tabular-nums"
                >
                  {Math.round(zoom.transform.scale * 100)}%
                </output>
                <ViewerButton
                  label="Zoom in"
                  disabled={zoom.transform.scale >= 3}
                  onClick={() => zoomAtCenter(1.25)}
                >
                  <LuPlus aria-hidden="true" className="size-4" />
                </ViewerButton>
              </div>
              <ViewerButton
                label="Fit image"
                disabled={!zoomed}
                onClick={zoom.reset}
              >
                <LuMaximize aria-hidden="true" className="size-4" />
              </ViewerButton>
            </div>
          </footer>
        </div>
      </dialog>
    </SharedLayoutGroup>
  );
}
