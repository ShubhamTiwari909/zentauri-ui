"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { cn } from "../../lib/utils";
import {
  clamp,
  motionAllowed,
  pointerPoint,
  type SurfacePoint,
} from "../../hooks/useMotionSurface";
import {
  zuiPhotoTrailControl,
  zuiPhotoTrailPhoto,
} from "../../design-system/photo-trail";
import type { PhotoTrailProps } from "./types";
import { photoTrailVariants } from "./variants";

type Stamp = SurfacePoint & { id: number; src: string };

const demoPoints = [
  { x: 26, y: 55 },
  { x: 44, y: 37 },
  { x: 62, y: 60 },
  { x: 76, y: 43 },
];

function Photo({
  stamp,
  remove,
}: {
  stamp: Stamp;
  remove: (id: number) => void;
}) {
  const node = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const moving = motionAllowed();
    const animation = node.current?.animate?.(
      moving
        ? [
            { opacity: 0, scale: ".75" },
            { opacity: 1, scale: "1", offset: 0.12 },
            { opacity: 1, scale: "1", offset: 0.6 },
            { opacity: 0, scale: "1" },
          ]
        : [{ opacity: 1 }, { opacity: 1 }],
      { duration: moving ? 1900 : 900, easing: "ease-out", fill: "both" },
    );
    const timer = setTimeout(() => remove(stamp.id), moving ? 1900 : 900);
    return () => {
      animation?.cancel();
      clearTimeout(timer);
    };
  }, [stamp.id, remove]);

  return (
    <img
      ref={node}
      data-slot="photo"
      src={stamp.src}
      alt=""
      draggable={false}
      className={zuiPhotoTrailPhoto}
      style={{
        left: clamp(stamp.x, 100) + "%",
        top: clamp(stamp.y, 100) + "%",
        transform: `translate(-50%, -50%) rotate(${((stamp.id % 3) - 1) * 12}deg)`,
      }}
    />
  );
}

export function PhotoTrail({
  children,
  images,
  points,
  spacing = 10,
  maxPhotos = 6,
  hideControl,
  trailLabel = "Show trail",
  className,
  onPointerDown,
  onPointerMove,
  ...props
}: PhotoTrailProps) {
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const id = useRef(0);
  const last = useRef<SurfacePoint | null>(null);
  const lastTime = useRef(-Infinity);
  const previousPoints = useRef(points);
  const limit = Math.max(1, Math.trunc(clamp(maxPhotos, 12)));
  const remove = useCallback((key: number) => {
    setStamps((items) => items.filter((item) => item.id !== key));
  }, []);

  const stamp = useCallback(
    (next: readonly SurfacePoint[], replace = false) => {
      if (images.length === 0) return;
      const added = next.slice(-limit).flatMap((point) => {
        const key = id.current++;
        const src = images[key % images.length];
        return src ? [{ ...point, id: key, src }] : [];
      });
      setStamps((items) =>
        replace ? added : [...items, ...added].slice(-limit),
      );
    },
    [images, limit],
  );

  useEffect(() => {
    if (points && points !== previousPoints.current) stamp(points, true);
    previousPoints.current = points;
  }, [points, stamp]);

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const point = pointerPoint(event);
    const previous = last.current;
    const interval = motionAllowed() ? 32 : 180;
    if (event.timeStamp - lastTime.current < interval) return;
    if (
      previous &&
      Math.hypot(point.x - previous.x, point.y - previous.y) <
        Math.max(1, clamp(spacing, 100))
    )
      return;
    last.current = point;
    lastTime.current = event.timeStamp;
    stamp([point]);
  }

  return (
    <div
      data-slot="photo-trail"
      {...props}
      className={cn(photoTrailVariants(), className)}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented && event.button === 0) {
          last.current = null;
          handlePointer(event);
        }
      }}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (
          !event.defaultPrevented &&
          (event.pointerType !== "touch" || event.buttons)
        )
          handlePointer(event);
      }}
    >
      {children}
      {stamps.slice(-limit).map((item) => (
        <Photo key={item.id} stamp={item} remove={remove} />
      ))}
      {!hideControl && (
        <button
          type="button"
          disabled={images.length === 0}
          className={zuiPhotoTrailControl}
          onClick={() => stamp(demoPoints, true)}
        >
          {trailLabel}
        </button>
      )}
    </div>
  );
}
