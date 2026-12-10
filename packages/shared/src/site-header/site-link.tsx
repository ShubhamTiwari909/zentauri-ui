"use client";

import Link from "next/link";

import type { SiteChromeNavItem } from "./navigation";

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
  if (item.external) {
    return (
      <a
        href={item.href}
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
      href={item.href}
      className={className}
      onClick={onNavigate}
      aria-label={label}
    >
      {children ?? item.label}
    </Link>
  );
}
