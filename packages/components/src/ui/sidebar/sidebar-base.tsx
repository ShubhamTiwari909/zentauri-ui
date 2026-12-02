"use client";

import { useEffect, useId, useState } from "react";

import { zuiSidebarGroupLabel } from "../../design-system/sidebar";
import { useControllableState } from "../../hooks/useControllableState";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { cn } from "../../lib/utils";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../drawer";
import type { SidebarLinkProps, SidebarProps } from "./types";
import {
  sidebarLinkVariants,
  sidebarToggleVariants,
  sidebarVariants,
} from "./variants";

export function SidebarBase({
  title,
  appearance,
  label = "Workspace navigation",
  groups,
  activeHref,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  onNavigate,
  renderLink,
  className,
}: SidebarProps) {
  const id = useId();
  const surface = sidebarVariants({ appearance: appearance ?? "default" });
  const desktop = useMediaQuery("(min-width: 48rem)");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useControllableState({
    value: collapsedProp,
    defaultValue: defaultCollapsed,
    onChange: onCollapsedChange,
  });

  useEffect(() => {
    if (desktop) setMobileOpen(false);
  }, [desktop]);

  function renderNavigation(mobile: boolean) {
    return (
      <nav
        id={mobile ? undefined : id}
        aria-label={label}
        hidden={!mobile && collapsed}
        data-slot="sidebar-navigation"
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
      >
        {groups.map((group) => (
          <div key={group.label} className="mb-4 last:mb-0">
            <p className={zuiSidebarGroupLabel}>{group.label}</p>
            <ul className="space-y-1">
              {group.items.map(({ href, label: itemLabel, icon }) => {
                const active = href === activeHref;
                const linkProps: SidebarLinkProps = {
                  href,
                  "aria-current": active ? "page" : undefined,
                  className: sidebarLinkVariants({ active }),
                  onClick: (event) => {
                    if (
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;

                    onNavigate?.(href, event);
                    if (mobile) setMobileOpen(false);
                  },
                  children: (
                    <>
                      {icon && (
                        <span className="shrink-0" aria-hidden="true">
                          {icon}
                        </span>
                      )}
                      <span className="min-w-0">{itemLabel}</span>
                    </>
                  ),
                };

                return (
                  <li key={href}>
                    {renderLink ? renderLink(linkProps) : <a {...linkProps} />}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    );
  }

  const panelIcon = (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    >
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M9.5 5v14" />
    </svg>
  );

  return (
    <div data-slot="sidebar" className={cn("shrink-0", className)}>
      <div
        data-slot="sidebar-desktop"
        data-state={collapsed ? "collapsed" : "expanded"}
        className={cn(
          "hidden h-full flex-col border-e min-[48rem]:flex",
          collapsed ? "w-14" : "w-56",
          surface,
        )}
      >
        <div
          className={cn(
            "flex min-h-14 items-center gap-2 px-2",
            collapsed ? "justify-center" : "justify-between ps-5",
          )}
        >
          {!collapsed && (
            <span className="min-w-0 truncate text-sm font-semibold">
              {title}
            </span>
          )}
          <button
            type="button"
            className={sidebarToggleVariants()}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-controls={id}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            {panelIcon}
          </button>
        </div>
        {renderNavigation(false)}
      </div>
      <Drawer open={!desktop && mobileOpen} onOpenChange={setMobileOpen}>
        <div
          className={cn(
            "flex min-h-14 items-center gap-2 border-b px-2 min-[48rem]:hidden",
            surface,
          )}
        >
          <DrawerTrigger
            className={cn(
              sidebarToggleVariants(),
              "border-0 bg-transparent p-0 dark:bg-transparent",
            )}
            aria-label="Open sidebar"
            aria-haspopup="dialog"
            aria-expanded={!desktop && mobileOpen}
          >
            {panelIcon}
          </DrawerTrigger>
          <span className="min-w-0 truncate text-sm font-semibold">
            {title}
          </span>
        </div>
        <DrawerContent
          side="left"
          className={cn(
            "flex w-72 max-w-[calc(100%-2rem)] flex-col p-0",
            surface,
          )}
        >
          <DrawerHeader className="mb-2 min-h-14 justify-center ps-5 pe-16">
            <DrawerTitle className="truncate text-base">{title}</DrawerTitle>
          </DrawerHeader>
          <DrawerClose
            className={cn(
              "top-2 text-inherit dark:text-inherit focus-visible:ring-0",
              sidebarToggleVariants(),
            )}
          />
          {mobileOpen && !desktop ? renderNavigation(true) : null}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
