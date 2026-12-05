"use client";

import { useEffect, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContentAnimated,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@zentauri-ui/zentauri-components/ui/drawer/animated";
import { FiList, FiX } from "react-icons/fi";

import type { SiteChromeNavItem } from "./navigation";
import { SitePaletteSelect } from "../site-palette";
import { SiteNavLink } from "./site-link";

const sectionLabels: Record<"build" | "catalog" | "more", readonly string[]> = {
  build: ["Installation", "Components", "Hooks"],
  catalog: ["Animations", "Typography", "Charts", "Design tokens"],
  more: ["VisualGuard", "Contact", "Demos", "GitHub"],
};

const drawerNavLinkClassName =
  "group flex items-center justify-between rounded-lg border border-white/0 bg-white/[0.02] px-3.5 py-3 text-base font-medium text-site-dark-ink underline-offset-4 transition duration-200 hover:-translate-y-0.5 hover:border-site-accent/20 hover:bg-site-accent/[0.07] hover:text-site-dark-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-accent/60";

function mobileNavSections(navItems: readonly SiteChromeNavItem[]) {
  const used = new Set<string>();
  const groups = [
    {
      title: "Start",
      items: navItems.filter((item) =>
        sectionLabels.build.includes(item.label),
      ),
    },
    {
      title: "Library",
      items: navItems.filter((item) =>
        sectionLabels.catalog.includes(item.label),
      ),
    },
    {
      title: "More",
      items: navItems.filter((item) => sectionLabels.more.includes(item.label)),
    },
  ].map((group) => {
    group.items.forEach((item) => used.add(item.href));
    return group;
  });

  const uncategorized = navItems.filter((item) => !used.has(item.href));
  return uncategorized.length > 0
    ? [...groups, { title: "Other", items: uncategorized }]
    : groups;
}

export function SiteHeaderMobile({
  navItems,
}: {
  navItems: readonly SiteChromeNavItem[];
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const media = window.matchMedia("(min-width: 1280px)");
    const closeIfWide = () => {
      if (media.matches) {
        setMobileNavOpen(false);
      }
    };

    closeIfWide();
    media.addEventListener("change", closeIfWide);
    return () => media.removeEventListener("change", closeIfWide);
  }, []);

  const navSections = mobileNavSections(navItems).filter(
    (section) => section.items.length > 0,
  );

  return (
    <Drawer open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
      <DrawerTrigger
        appearance="glass"
        className="h-10 w-10 items-center justify-center rounded-xl border-white/10 bg-white/[0.04] p-0 text-site-dark-muted shadow-sm shadow-slate-950/20 transition duration-200 hover:border-site-accent/25 hover:bg-site-accent/[0.08] hover:text-site-dark-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-site-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-site-dark"
        aria-label="Open site navigation"
        aria-expanded={mobileNavOpen}
      >
        <FiList className="h-6 w-6" aria-hidden />
      </DrawerTrigger>
      <DrawerContentAnimated
        animation="slide"
        className="overflow-hidden border-l border-white/10 bg-site-dark p-0 text-site-dark-ink shadow-2xl shadow-slate-950/60 backdrop-blur-xl"
        side="right"
        appearance="glass"
        size="md"
      >
        <DrawerHeader className="mb-0 border-b border-white/10 px-5 py-5 pr-14">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-site-accent/10 ring-1 ring-site-accent/25">
              <span className="text-sm font-bold tracking-tight text-site-accent">
                Z
              </span>
            </span>
            <div>
              <DrawerTitle className="text-base font-semibold text-site-dark-ink">
                Navigate
              </DrawerTitle>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.18em] text-site-dark-muted">
                Zentauri UI
              </p>
            </div>
          </div>
          <DrawerClose className="right-5 top-5 rounded-lg text-site-dark-muted transition hover:bg-white/10 hover:text-site-dark-ink">
            <FiX className="h-5 w-5" aria-hidden />
          </DrawerClose>
        </DrawerHeader>
        <DrawerBody className="overflow-y-auto px-5 py-5 text-site-dark-ink">
          <SitePaletteSelect className="mb-5 min-[376px]:hidden" />
          <nav aria-label="Mobile main" className="space-y-7">
            {navSections.map((section) => (
              <section key={section.title} className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-site-dark-muted">
                  {section.title}
                </p>
                <ul className="space-y-2">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <SiteNavLink
                        item={item}
                        className={drawerNavLinkClassName}
                        onNavigate={() => setMobileNavOpen(false)}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </nav>
        </DrawerBody>
      </DrawerContentAnimated>
    </Drawer>
  );
}
