"use client";

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import {
  zuiWheelPickerList,
  zuiWheelPickerOption,
} from "../../design-system/wheel-picker";
import { useControllableState } from "../../hooks/useControllableState";
import type { WheelPickerProps } from "./types";
import { wheelPickerVariants } from "./variants";

const rowHeight = 44;
const scrollSettleMs = 120;

export function WheelPicker({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
}: WheelPickerProps) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const scrollTimer = useRef<number>(undefined);
  const enabled = options.flatMap((option, index) =>
    option.disabled ? [] : [index],
  );
  const [selection, select] = useControllableState({
    value,
    defaultValue,
    onChange: (next) => {
      if (next !== undefined) onValueChange?.(next);
    },
  });
  const match = enabled.find((index) => options[index]?.value === selection);
  const activeIndex = match ?? (value === undefined ? enabled[0] : undefined);
  const activeOption =
    activeIndex === undefined ? undefined : options[activeIndex];

  useEffect(() => {
    window.clearTimeout(scrollTimer.current);
    if (list.current && activeIndex !== undefined) {
      list.current.scrollTop = activeIndex * rowHeight;
    }
    return () => window.clearTimeout(scrollTimer.current);
  }, [activeIndex]);

  function choose(index: number) {
    window.clearTimeout(scrollTimer.current);
    const option = options[index];
    if (!option || option.disabled) return;
    if (list.current) list.current.scrollTop = index * rowHeight;
    if (index !== activeIndex) select(option.value);
  }

  function settleScroll() {
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => {
      if (!list.current || !enabled.length) return;
      const position = list.current.scrollTop / rowHeight;
      const nearest = enabled.reduce((best, current) =>
        Math.abs(current - position) < Math.abs(best - position)
          ? current
          : best,
      );
      choose(nearest);
    }, scrollSettleMs);
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (!enabled.length) return;
    const position =
      activeIndex === undefined ? -1 : enabled.indexOf(activeIndex);
    let next: number | undefined;
    switch (event.key) {
      case "ArrowDown":
        next = enabled[Math.min(enabled.length - 1, position + 1)];
        break;
      case "ArrowUp":
        next = enabled[Math.max(0, position - 1)];
        break;
      case "Home":
        next = enabled[0];
        break;
      case "End":
        next = enabled.at(-1);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (next !== undefined) choose(next);
  }

  return (
    <div
      data-slot="wheel-picker"
      className={wheelPickerVariants({ className })}
    >
      <span id={`${id}-label`} className="text-sm font-medium">
        {label}
      </span>
      <div
        ref={list}
        role="listbox"
        tabIndex={enabled.length ? 0 : -1}
        aria-labelledby={`${id}-label`}
        aria-activedescendant={
          activeIndex === undefined ? undefined : `${id}-${activeIndex}`
        }
        className={zuiWheelPickerList}
        style={{ height: rowHeight * 3, paddingBlock: rowHeight }}
        onKeyDown={handleKey}
        onScroll={settleScroll}
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            aria-disabled={option.disabled || undefined}
            className={zuiWheelPickerOption}
            style={{ height: rowHeight }}
            onClick={() => {
              if (option.disabled) return;
              list.current?.focus({ preventScroll: true });
              choose(index);
            }}
          >
            {option.label}
          </div>
        ))}
      </div>
      {name && activeOption && (
        <input type="hidden" name={name} value={activeOption.value} />
      )}
    </div>
  );
}
