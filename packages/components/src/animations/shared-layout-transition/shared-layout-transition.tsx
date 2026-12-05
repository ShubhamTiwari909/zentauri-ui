"use client";

import { useId, type ReactNode } from "react";
import {
  LayoutGroup,
  motion,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";

export type SharedLayoutGroupProps = { id?: string; children: ReactNode };

export function SharedLayoutGroup({ id, children }: SharedLayoutGroupProps) {
  const generatedId = useId();
  return <LayoutGroup id={id ?? generatedId}>{children}</LayoutGroup>;
}

export type SharedLayoutTransitionProps = Omit<
  HTMLMotionProps<"div">,
  "layoutId" | "layout"
> & {
  layoutId: string;
};

export function SharedLayoutTransition({
  layoutId,
  transition = { type: "spring", bounce: 0.18, duration: 0.35 },
  ...props
}: SharedLayoutTransitionProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      {...props}
      layoutId={reduce ? undefined : layoutId}
      transition={reduce ? { duration: 0 } : transition}
    />
  );
}
