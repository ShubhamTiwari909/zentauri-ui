"use client";

import { useRef, useState } from "react";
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
    id: "coast",
    title: "Woodland trail",
    url: "https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1280&q=85",
  },
];

export default function GalleryLightbox() {
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const zoom = usePanZoom({ minScale: 0.25, maxScale: 3 });
  const viewport = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const active = selected === null ? null : photos[selected];

  function zoomAtCenter(factor: number) {
    const view = viewport.current;
    if (view)
      zoom.zoomBy(factor, {
        x: view.clientWidth / 2,
        y: view.clientHeight / 2,
      });
  }

  function close() {
    setSelected(null);
    opener.current?.focus();
  }

  function open(index: number, trigger: HTMLButtonElement) {
    opener.current = trigger;
    zoom.reset();
    setSelected(index);
    dialog.current?.showModal();
  }

  return (
    <SharedLayoutGroup>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            className="overflow-hidden rounded-xl border border-current/15 text-start"
            aria-haspopup="dialog"
            onClick={(event) => open(index, event.currentTarget)}
          >
            {selected === index ? (
              <div className="aspect-[4/3]" />
            ) : (
              <SharedLayoutTransition
                layoutId={photo.id}
                className="aspect-[4/3] overflow-hidden bg-current/10"
              >
                <img
                  src={photo.url}
                  alt=""
                  className="size-full object-cover"
                />
              </SharedLayoutTransition>
            )}
            <span className="block p-2 text-sm font-medium">{photo.title}</span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label={active?.title ?? "Photo viewer"}
        className="m-auto w-[min(92vw,56rem)] max-w-none overflow-hidden rounded-xl bg-white p-0 text-zinc-900 backdrop:bg-black/65 dark:bg-zinc-900 dark:text-white"
        onClose={close}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="p-3">
          <button
            type="button"
            autoFocus
            className="mb-2 rounded border border-current/20 px-2 py-1 text-sm"
            onClick={() => dialog.current?.close()}
          >
            Close viewer
          </button>
          <div
            className="mb-2 flex flex-wrap gap-2 text-sm"
            role="group"
            aria-label="Image zoom controls"
          >
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => zoomAtCenter(1.25)}
            >
              Zoom in
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => zoomAtCenter(0.8)}
            >
              Zoom out
            </button>
            <button type="button" onClick={zoom.reset}>
              Reset zoom
            </button>
            <button
              type="button"
              onClick={() => {
                if (image.current && viewport.current)
                  zoom.fit(
                    {
                      width: image.current.offsetWidth,
                      height: image.current.offsetHeight,
                    },
                    viewport.current.getBoundingClientRect(),
                  );
              }}
            >
              Fit image
            </button>
          </div>
          {active && (
            <div
              ref={viewport}
              tabIndex={0}
              role="region"
              aria-label="Image viewport. Arrow keys pan the image."
              className="overflow-hidden rounded-lg"
              onKeyDown={(event) => {
                const offsets: Record<string, [number, number]> = {
                  ArrowLeft: [24, 0],
                  ArrowRight: [-24, 0],
                  ArrowUp: [0, 24],
                  ArrowDown: [0, -24],
                };
                const offset = offsets[event.key];
                if (!offset) return;
                event.preventDefault();
                zoom.panBy({ x: offset[0], y: offset[1] });
              }}
            >
              <SharedLayoutTransition
                layoutId={active.id}
                className={
                  reducedMotion
                    ? "transition-opacity duration-150 starting:opacity-0"
                    : undefined
                }
              >
                <img
                  ref={image}
                  src={active.url}
                  alt={active.title}
                  className="max-h-[66vh] w-full object-contain"
                  style={{
                    transformOrigin: "top left",
                    transform: `translate(${zoom.transform.x}px, ${zoom.transform.y}px) scale(${zoom.transform.scale})`,
                  }}
                />
              </SharedLayoutTransition>
            </div>
          )}
        </div>
      </dialog>
    </SharedLayoutGroup>
  );
}
