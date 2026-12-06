"use client";

import Link from "next/link";

import { useSitePalette } from "../site-palette";
import { SITE_PALETTE_QUERY } from "../site-palette/palettes";
import {
  ZENTAURI_DEMOS_ORIGIN,
  ZENTAURI_LIBRARY_ORIGIN,
  type SiteChromeNavItem,
} from "./navigation";

const siteOrigins = new Set([ZENTAURI_LIBRARY_ORIGIN, ZENTAURI_DEMOS_ORIGIN]);

export function SiteNavLink({
  item,
  className,
  onNavigate,
  children,
  label,
}: {
  item: SiteChromeNavItem;
  className: string;
  onNavigate?: () => void;
  children?: React.ReactNode;
  label?: string;
}) {
  const state = useSitePalette();
  let href = item.href;

  if (state && href.startsWith("https://")) {
    const url = new URL(href);
    if (siteOrigins.has(url.origin)) {
      url.searchParams.set(SITE_PALETTE_QUERY, state.palette);
      href = url.toString();
    }
  }

  if (item.external) {
    return (
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onNavigate}
      >
        {children ?? item.label}
      </a>
    );
  }

  return (
    <Link
      href={href}
      className={className}
      onClick={onNavigate}
      aria-label={label}
    >
      {children ?? item.label}
    </Link>
  );
}
