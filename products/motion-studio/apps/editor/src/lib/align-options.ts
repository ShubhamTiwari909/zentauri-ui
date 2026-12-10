import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  type LucideIcon,
} from "lucide-react";
import type { Align } from "../state/layout-edits";

/** The six edges and centres layers align to, shared by the inspector's align controls. */
export const ALIGN: { edge: Align; label: string; Icon: LucideIcon }[] = [
  { edge: "left", label: "Align left edges", Icon: AlignStartVertical },
  { edge: "hcenter", label: "Align horizontal centres", Icon: AlignCenterVertical },
  { edge: "right", label: "Align right edges", Icon: AlignEndVertical },
  { edge: "top", label: "Align top edges", Icon: AlignStartHorizontal },
  { edge: "vcenter", label: "Align vertical centres", Icon: AlignCenterHorizontal },
  { edge: "bottom", label: "Align bottom edges", Icon: AlignEndHorizontal },
];

/** A square align button, as the inspector draws them. */
export const alignButton =
  "grid h-8 place-items-center rounded-control border border-rule bg-raised text-ink transition-colors hover:bg-row-hover disabled:cursor-not-allowed disabled:text-ink-soft/50 disabled:hover:bg-raised";
