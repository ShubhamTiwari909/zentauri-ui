"use client";

import {
  zuiBottomNavigationAction,
  zuiBottomNavigationActive,
  zuiBottomNavigationFocus,
  zuiBottomNavigationItem,
} from "../../design-system/bottom-navigation";
import { cn } from "../../lib/utils";
import type { BottomNavigationProps } from "./types";
import { bottomNavigationVariants } from "./variants";

const placementClasses = {
  inline: "",
  sticky: "sticky bottom-0 z-20",
  fixed: "fixed inset-x-0 bottom-0 z-40",
};

export function BottomNavigationBase({
  appearance,
  items,
  activeId,
  placement = "inline",
  className,
  onNavigate,
  ...props
}: BottomNavigationProps) {
  return (
    <nav
      aria-label="Bottom navigation"
      {...props}
      data-slot="bottom-navigation"
      className={cn(
        bottomNavigationVariants({ appearance }),
        placementClasses[placement],
        className,
      )}
    >
      {items.map((item) => (
        <a
          key={item.id}
          href={item.href}
          aria-current={activeId === item.id ? "page" : undefined}
          className={cn(
            zuiBottomNavigationItem,
            zuiBottomNavigationAction,
            zuiBottomNavigationFocus,
            activeId === item.id && zuiBottomNavigationActive,
          )}
          onClick={(event) => {
            if (
              !event.defaultPrevented &&
              event.button === 0 &&
              !event.altKey &&
              !event.ctrlKey &&
              !event.metaKey &&
              !event.shiftKey
            )
              onNavigate?.(item, event);
          }}
        >
          {item.icon && (
            <span aria-hidden className="text-base">
              {item.icon}
            </span>
          )}
          <span className="w-full wrap-anywhere">{item.label}</span>
        </a>
      ))}
    </nav>
  );
}
