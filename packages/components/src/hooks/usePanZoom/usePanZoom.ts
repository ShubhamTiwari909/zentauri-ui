"use client";

import { useCallback, useEffect, useState } from "react";

export type PanZoomPoint = { x: number; y: number };
export type PanZoomSize = { width: number; height: number };
export type PanZoomTransform = PanZoomPoint & { scale: number };
export type UsePanZoomOptions = { minScale?: number; maxScale?: number };

const initialTransform: PanZoomTransform = { x: 0, y: 0, scale: 1 };

export function usePanZoom({
  minScale = 0.1,
  maxScale = 8,
}: UsePanZoomOptions = {}) {
  const min = Number.isFinite(minScale) ? Math.max(0.001, minScale) : 0.1;
  const max = Math.max(min, Number.isFinite(maxScale) ? maxScale : 8);
  const clamp = useCallback(
    (scale: number) => Math.min(max, Math.max(min, scale)),
    [min, max],
  );
  const [transform, setTransform] = useState<PanZoomTransform>(() => ({
    ...initialTransform,
    scale: clamp(1),
  }));

  useEffect(() => {
    setTransform((current) => {
      const scale = clamp(current.scale);
      return scale === current.scale ? current : { ...current, scale };
    });
  }, [clamp]);

  const panBy = useCallback(({ x, y }: PanZoomPoint) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    setTransform((current) => ({
      ...current,
      x: current.x + x,
      y: current.y + y,
    }));
  }, []);

  const zoomBy = useCallback(
    (factor: number, origin: PanZoomPoint = { x: 0, y: 0 }) => {
      if (
        !Number.isFinite(factor) ||
        factor <= 0 ||
        !Number.isFinite(origin.x) ||
        !Number.isFinite(origin.y)
      )
        return;
      setTransform((current) => {
        const scale = clamp(current.scale * factor);
        const ratio = scale / current.scale;
        return {
          x: origin.x - (origin.x - current.x) * ratio,
          y: origin.y - (origin.y - current.y) * ratio,
          scale,
        };
      });
    },
    [clamp],
  );

  const fit = useCallback(
    (content: PanZoomSize, viewport: PanZoomSize, padding = 0) => {
      const sizes = [
        content.width,
        content.height,
        viewport.width,
        viewport.height,
      ];
      if (
        sizes.some(
          (dimension) => !Number.isFinite(dimension) || dimension <= 0,
        ) ||
        !Number.isFinite(padding)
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
    },
    [clamp],
  );

  const reset = useCallback(() => {
    setTransform({ ...initialTransform, scale: clamp(1) });
  }, [clamp]);

  return { transform, panBy, zoomBy, fit, reset };
}
