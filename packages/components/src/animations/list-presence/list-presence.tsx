"use client";

import type { ComponentPropsWithoutRef, Key, ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "framer-motion";

export type ListPresenceProps<T> = Omit<
  ComponentPropsWithoutRef<"ul">,
  "children"
> & {
  items: readonly T[];
  getKey: (item: T) => Key;
  children: (item: T) => ReactNode;
  itemClassName?: string;
  transition?: Transition;
};

export function ListPresence<T>({
  items,
  getKey,
  children,
  itemClassName,
  transition = { duration: 0.2 },
  ...props
}: ListPresenceProps<T>) {
  const reduce = useReducedMotion();
  return (
    <ul {...props}>
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.li
            key={getKey(item)}
            className={itemClassName}
            layout={!reduce}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={reduce ? { duration: 0 } : transition}
          >
            {children(item)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
