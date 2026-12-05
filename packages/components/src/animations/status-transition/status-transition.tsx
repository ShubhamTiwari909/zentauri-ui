"use client";

import type { ComponentPropsWithoutRef } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";

export type StatusTransitionProps = ComponentPropsWithoutRef<"div"> & {
  status: string;
  label: string;
  transition?: Transition;
};

export function StatusTransition({
  status,
  label,
  children,
  transition = { duration: 0.16 },
  ...props
}: StatusTransitionProps) {
  const reduce = useReducedMotion();
  return (
    <div {...props}>
      <span role="status" aria-atomic="true" className="sr-only">
        {label}
      </span>
      <div aria-hidden="true">
        {reduce ? (
          (children ?? label)
        ) : (
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={status}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={transition}
            >
              {children ?? label}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
