"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

import { useIsomorphicLayoutEffect } from "../../hooks/useIsomorphicLayoutEffect";
import { useResizeObserver } from "../../hooks/useResizeObserver";

export type AutoHeightCollapseProps = Omit<
  HTMLMotionProps<"div">,
  "animate" | "initial" | "exit" | "children"
> & {
  open: boolean;
  children?: ReactNode;
};

export function AutoHeightCollapse({
  open,
  children,
  style,
  transition = { duration: 0.25, ease: "easeInOut" },
  ...props
}: AutoHeightCollapseProps) {
  const reduce = useReducedMotion();
  const region = useRef<HTMLDivElement>(null);
  const [contentRef, size] = useResizeObserver<HTMLDivElement>({
    enabled: !reduce,
  });

  useIsomorphicLayoutEffect(() => {
    // Set the native attribute for both React 18 and React 19.
    if (region.current) region.current.inert = !open;
  }, [open]);

  return (
    <motion.div
      {...props}
      ref={region}
      aria-hidden={open ? props["aria-hidden"] : true}
      initial={false}
      animate={
        open
          ? {
              height: reduce ? "auto" : (size?.height ?? "auto"),
              visibility: "visible",
            }
          : { height: 0, transitionEnd: { visibility: "hidden" } }
      }
      transition={reduce ? { duration: 0 } : transition}
      style={{ ...style, overflow: "hidden" }}
    >
      <div ref={contentRef} style={{ display: "flow-root" }}>
        {children}
      </div>
    </motion.div>
  );
}
