import type { MotionElement } from "@motion-studio/core";
import { Circle, Group, Image, Spline, Square, Type } from "lucide-react";

const ICONS = {
  text: Type,
  rect: Square,
  ellipse: Circle,
  image: Image,
  group: Group,
  path: Spline,
} as const;

export function ElementIcon({ type }: { type: MotionElement["type"] }) {
  const Icon = ICONS[type];
  return <Icon size={14} strokeWidth={1.75} aria-hidden className="shrink-0" />;
}
