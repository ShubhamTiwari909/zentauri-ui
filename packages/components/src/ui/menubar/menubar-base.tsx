"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  zuiMenubarAction,
  zuiMenubarActive,
  zuiMenubarAppearances,
  zuiMenubarFocus,
  zuiMenubarItem,
  zuiMenubarMenu,
  zuiMenubarTrigger,
} from "../../design-system/menubar";
import { cn } from "../../lib/utils";
import type { MenubarProps } from "./types";
import { menubarVariants } from "./variants";

type MenuFocus = "first" | "last";

export function MenubarBase({
  appearance,
  menus,
  onAction,
  className,
  onBlur,
  ...props
}: MenubarProps) {
  const id = useId();
  const localRoot = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string>();
  const [open, setOpen] = useState<{ id: string; focus: MenuFocus }>();
  const enabled = menus.filter(
    (menu) => !menu.disabled && menu.items.some((item) => !item.disabled),
  );
  const active = enabled.find((menu) => menu.id === activeId) ?? enabled[0];
  const openedMenu = enabled.find((menu) => menu.id === open?.id);
  const triggerId = (menuId: string) =>
    id + "-trigger-" + encodeURIComponent(menuId);
  const menuId = (value: string) => id + "-menu-" + encodeURIComponent(value);

  function focusTrigger(value: string | undefined) {
    if (!value) return;
    document.getElementById(triggerId(value))?.focus();
  }

  function enabledItems() {
    return Array.from(
      popup.current?.querySelectorAll<HTMLButtonElement>(
        "button:not(:disabled)",
      ) ?? [],
    );
  }

  useLayoutEffect(() => {
    if (!open) return;
    const items = popup.current?.querySelectorAll<HTMLButtonElement>(
      "button:not(:disabled)",
    );
    if (items?.length) {
      const item = open.focus === "first" ? items[0] : items[items.length - 1];
      item?.focus();
    }
  }, [open, openedMenu?.id]);

  useEffect(() => {
    if (!openedMenu) return;
    function dismiss(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !localRoot.current?.contains(event.target)
      )
        setOpen(undefined);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [openedMenu]);

  function switchMenu(event: KeyboardEvent, current: string) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key !== forward && event.key !== backward) return false;
    const index = enabled.findIndex((menu) => menu.id === current);
    const next =
      enabled[
        (index + (event.key === forward ? 1 : -1) + enabled.length) %
          enabled.length
      ];
    if (!next) return false;
    event.preventDefault();
    setActiveId(next.id);
    if (openedMenu) setOpen({ id: next.id, focus: "first" });
    else focusTrigger(next.id);
    return true;
  }

  return (
    <div ref={localRoot} className="relative w-fit max-w-full">
      <div
        aria-label="Application menu"
        {...props}
        role="menubar"
        data-slot="menubar"
        className={cn(menubarVariants({ appearance }), className)}
        onBlur={(event) => {
          onBlur?.(event);
          if (
            !(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget)
          )
            setOpen(undefined);
        }}
      >
        {menus.map((menu) => {
          const isOpen = openedMenu?.id === menu.id;
          const disabled = !enabled.includes(menu);
          return (
            <button
              key={menu.id}
              type="button"
              role="menuitem"
              id={triggerId(menu.id)}
              disabled={disabled}
              tabIndex={!openedMenu && menu.id === active?.id ? 0 : -1}
              aria-haspopup="menu"
              aria-expanded={isOpen}
              aria-controls={isOpen ? menuId(menu.id) : undefined}
              className={cn(
                zuiMenubarTrigger,
                zuiMenubarAction,
                zuiMenubarFocus,
                isOpen && zuiMenubarActive,
              )}
              onFocus={() => setActiveId(menu.id)}
              onClick={() =>
                setOpen(isOpen ? undefined : { id: menu.id, focus: "first" })
              }
              onKeyDown={(event) => {
                if (switchMenu(event, menu.id)) return;
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setOpen({
                    id: menu.id,
                    focus: event.key === "ArrowDown" ? "first" : "last",
                  });
                } else if (event.key === "Home" || event.key === "End") {
                  event.preventDefault();
                  focusTrigger(
                    event.key === "Home" ? enabled[0]?.id : enabled.at(-1)?.id,
                  );
                }
              }}
            >
              {menu.label}
            </button>
          );
        })}
        {openedMenu && (
          <div
            ref={popup}
            role="menu"
            id={menuId(openedMenu.id)}
            aria-labelledby={triggerId(openedMenu.id)}
            className={cn(
              zuiMenubarAppearances[appearance ?? "default"],
              zuiMenubarMenu,
            )}
            onKeyDown={(event) => {
              if (switchMenu(event, openedMenu.id)) return;
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                focusTrigger(openedMenu.id);
                setOpen(undefined);
                return;
              }
              const items = enabledItems();
              const index = items.indexOf(event.target as HTMLButtonElement);
              if (index < 0) return;
              let next: HTMLButtonElement | undefined;
              if (event.key === "ArrowDown")
                next = items[(index + 1) % items.length];
              else if (event.key === "ArrowUp")
                next = items[(index + items.length - 1) % items.length];
              else if (event.key === "Home") next = items[0];
              else if (event.key === "End") next = items[items.length - 1];
              else if (
                event.key.length === 1 &&
                event.key !== " " &&
                !event.altKey &&
                !event.ctrlKey &&
                !event.metaKey
              ) {
                const ordered = [
                  ...items.slice(index + 1),
                  ...items.slice(0, index + 1),
                ];
                next = ordered.find((item) =>
                  item.textContent
                    ?.toLowerCase()
                    .startsWith(event.key.toLowerCase()),
                );
              }
              if (next) {
                event.preventDefault();
                next.focus();
              }
            }}
          >
            {openedMenu.items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={item.disabled}
                className={cn(
                  zuiMenubarItem,
                  zuiMenubarAction,
                  zuiMenubarFocus,
                )}
                onClick={() => {
                  focusTrigger(openedMenu.id);
                  setOpen(undefined);
                  onAction?.(item.id, openedMenu.id);
                }}
              >
                <span className="wrap-anywhere">{item.label}</span>
                {item.shortcut && (
                  <kbd className="shrink-0 font-mono text-xs opacity-75">
                    {item.shortcut}
                  </kbd>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
