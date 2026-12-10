"use client";

import { useState } from "react";

export type PanZoomPoint = { x: number; y: number };
export type PanZoomSize = { width: number; height: number };
export type PanZoomTransform = PanZoomPoint & { scale: number };
export type UsePanZoomOptions = { minScale?: number; maxScale?: number };

const initialTransform: PanZoomTransform = { x: 0, y: 0, scale: 1 };

export function usePanZoom({
  minScale = 0.1,
  maxScale = 8,
}: UsePanZoomOptions = {}) {
  const min = Math.max(0.001, minScale);
  const max = Math.max(min, maxScale);
  const clamp = (scale: number) => Math.min(max, Math.max(min, scale));
  const [transform, setTransform] = useState<PanZoomTransform>(() => ({
    ...initialTransform,
    scale: clamp(1),
  }));

  function panBy({ x, y }: PanZoomPoint) {
    setTransform((current) => ({
      ...current,
      x: current.x + x,
      y: current.y + y,
    }));
  }

  function zoomBy(factor: number, origin: PanZoomPoint = { x: 0, y: 0 }) {
    if (!Number.isFinite(factor) || factor <= 0) return;
    setTransform((current) => {
      const scale = clamp(current.scale * factor);
      const ratio = scale / current.scale;
      return {
        x: origin.x - (origin.x - current.x) * ratio,
        y: origin.y - (origin.y - current.y) * ratio,
        scale,
      };
    });
  }

  function fit(content: PanZoomSize, viewport: PanZoomSize, padding = 0) {
    if (
      content.width <= 0 ||
      content.height <= 0 ||
      viewport.width <= 0 ||
      viewport.height <= 0
    )
      return;
    const scale = clamp(
      Math.min(
        (viewport.width - 2 * padding) / content.width,
        (viewport.height - 2 * padding) / content.height,
      ),
    );
    setTransform({
      x: (viewport.width - content.width * scale) / 2,
      y: (viewport.height - content.height * scale) / 2,
      scale,
    });
  }

  function reset() {
    setTransform({ ...initialTransform, scale: clamp(1) });
  }

  return { transform, panBy, zoomBy, fit, reset };
}
