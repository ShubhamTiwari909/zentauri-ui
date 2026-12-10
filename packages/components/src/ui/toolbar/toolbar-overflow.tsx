"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  useOverflowItems,
  type OverflowItem,
} from "../../hooks/useOverflowItems";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { Toolbar, ToolbarButton, ToolbarItem } from "./toolbar";
import type { ToolbarOverflowProps } from "./types";
import { toolbarItemVariants } from "./variants";

const defaultGap = 4;

export function ToolbarOverflow({
  actions,
  overflowLabel = "More actions",
  size,
  className,
  disabled,
  ...props
}: ToolbarOverflowProps) {
  const root = useRef<HTMLDivElement>(null);
  const measurements = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [metrics, setMetrics] = useState<{
    items: OverflowItem[];
    availableWidth: number;
    overflowWidth: number;
    gap: number;
  }>();
  const focusedAction = useRef<string | null>(null);

  useLayoutEffect(() => {
    const outer = root.current;
    const ruler = measurements.current;
    const bar = outer?.querySelector<HTMLDivElement>('[data-slot="toolbar"]');
    if (!outer || !ruler || !bar) return;
    const update = () => {
      const items = Array.from(
        ruler.querySelectorAll<HTMLElement>("[data-action-id]"),
      ).map((element, index) => ({
        id: element.dataset.actionId!,
        priority: actions[index]?.priority,
        width: element.getBoundingClientRect().width,
      }));
      const style = getComputedStyle(bar);
      const padding =
        (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0);
      setMetrics({
        items,
        gap: Number.isFinite(parseFloat(style.columnGap))
          ? parseFloat(style.columnGap)
          : defaultGap,
        availableWidth: bar.clientWidth - padding,
        overflowWidth:
          ruler.lastElementChild?.getBoundingClientRect().width ?? 0,
      });
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(bar);
    observer.observe(ruler);
    for (const element of ruler.children) observer.observe(element);
    return () => observer.disconnect();
  }, [actions, overflowLabel, size]);

  const partition = useOverflowItems({
    items: metrics?.items ?? actions.map((action) => ({ ...action, width: 0 })),
    availableWidth: metrics?.availableWidth ?? Infinity,
    overflowWidth: metrics?.overflowWidth ?? 0,
    gap: metrics?.gap ?? defaultGap,
  });
  const overflowIds = useMemo(
    () => new Set(partition.overflow.map((item) => item.id)),
    [partition.overflow],
  );
  const overflow = actions.filter((action) => overflowIds.has(action.id));
  const visible = actions.filter((action) => !overflowIds.has(action.id));

  useLayoutEffect(() => {
    if (
      focusedAction.current &&
      overflowIds.has(focusedAction.current) &&
      document.activeElement === document.body
    ) {
      moreButton.current?.focus();
      focusedAction.current = null;
    }
    if ((!overflow.length || disabled) && open) setOpen(false);
  }, [disabled, open, overflow.length, overflowIds]);

  return (
    <div ref={root} className="relative min-w-0">
      <div
        className="pointer-events-none invisible absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div ref={measurements} className="flex w-max gap-1">
          {actions.map((action) => (
            <span
              key={action.id}
              data-action-id={action.id}
              className={toolbarItemVariants({ size })}
            >
              {action.label}
            </span>
          ))}
          <span className={toolbarItemVariants({ size })}>⋯</span>
        </div>
      </div>
      <Toolbar
        {...props}
        wrap={false}
        size={size}
        disabled={disabled}
        className={className}
      >
        {visible.map((action) => (
          <ToolbarButton
            key={action.id}
            disabled={action.disabled}
            className="shrink-0 whitespace-nowrap"
            onFocus={() => {
              focusedAction.current = action.id;
            }}
            onBlur={() => {
              focusedAction.current = null;
            }}
            onClick={action.onAction}
          >
            {action.label}
          </ToolbarButton>
        ))}
        {!!overflow.length && (
          <Popover open={open && !disabled} onOpenChange={setOpen}>
            <PopoverTrigger>
              <ToolbarItem disabled={disabled}>
                <button
                  ref={moreButton}
                  type="button"
                  aria-label={overflowLabel}
                  onFocus={() => {
                    focusedAction.current = null;
                  }}
                >
                  ⋯
                </button>
              </ToolbarItem>
            </PopoverTrigger>
            <PopoverContent align="end" aria-label={overflowLabel}>
              <div className="flex min-w-32 flex-col gap-1">
                {overflow.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={action.disabled}
                    className="rounded px-2 py-1 text-start text-sm hover:bg-current/10 disabled:opacity-50"
                    onClick={() => {
                      setOpen(false);
                      moreButton.current?.focus();
                      action.onAction();
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </Toolbar>
    </div>
  );
}
