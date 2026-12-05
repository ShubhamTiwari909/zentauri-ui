import { siteChromeNavItems } from "@/components/common/site-chrome-nav";
import {
  sidebarAnimationsData,
  sidebarComponentsData,
  sidebarHooksData,
  sidebarTypographyData,
  sidebarChartsData,
} from "@/components/sidebar/sidebar-data";
import { HOOK_PREVIEW_REGISTRY } from "@/lib/constants";

export type SiteSearchEntryRecord = {
  id: string;
  label: string;
  href: string;
  group?: string;
  description?: string;
  keywords?: readonly string[];
  external?: boolean;
};

const HOOK_SLUG_PREFIX = "/preview/hooks/";

const navKeywords: Record<string, readonly string[]> = {
  "/preview/components/glass-shatter": [
    "fragment surface",
    "break glass",
    "restore shards",
  ],
  "/preview/components/silk-page": [
    "pointer fabric deformation",
    "tilt silk",
    "fabric hover",
  ],
  "/preview/components/flashlight-mode": [
    "movable spotlight",
    "flashlight reveal",
    "cursor spotlight",
  ],
  "/preview/components/pour-scroll": [
    "scroll fill vessel",
    "scroll-driven liquid fill",
    "pour animation",
  ],
  "/preview/components/pond-ripple": [
    "tap ripple origin",
    "concentric water rings",
    "pond click effect",
  ],
  "/preview/components/photo-trail": [
    "cursor image trail",
    "pointer photo trail",
    "pictures follow mouse",
  ],
  "/preview/components/sunset-scroll": [
    "day to night scroll",
    "scroll sunset transition",
    "sun moon scroll",
  ],
  "/preview/components/follow-text": [
    "pointer reactive lettering",
    "letters follow cursor",
    "text tilt",
  ],
  "/preview/components/book-flip": [
    "accessible book navigation",
    "flip book pages",
    "page turn effect",
  ],
  "/preview/components/liquid-glass": [
    "translucent surface moving backdrop",
    "glass scroll overlay",
    "moving artwork blur",
  ],

  "/preview/components/sidebar": [
    "app shell",
    "dashboard navigation",
    "mobile navigation",
    "collapsible sidebar",
  ],
  "/preview/typography/editorial": [
    "Footnotes",
    "backlink",
    "citation",
    "reading time",
    "estimateReadingTime",
    "drop cap",
    "permalink",
    "article",
    "editorial",
  ],
  "/preview/typography/number-formatting": [
    "NumberText",
    "useNumberFormat",
    "Intl",
    "locale",
    "currency",
    "INR",
    "USD",
    "JPY",
    "percent",
    "bigint",
    "numeric",
    "tabular",
  ],
  "/preview/typography/highlighting": [
    "Mark",
    "HighlightText",
    "literal",
    "match",
    "search",
    "relevance",
  ],
  "/preview/typography/truncation": [
    "TruncateText",
    "ExpandableText",
    "clamp",
    "ellipsis",
    "overflow",
    "disclosure",
  ],
  "/visualguard": [
    "visualguard",
    "visual guard",
    "visual testing",
    "regression",
    "playwright",
    "screenshots",
    "open source",
    "gemini",
    "ollama",
  ],
  "/": ["home", "landing", "zentauri"],
  "/demo": ["demo", "landing", "templates", "showcase"],
  "/preview/installation": [
    "install",
    "setup",
    "npm",
    "package",
    "getting started",
  ],
  "/preview/tokens": [
    "tokens",
    "design tokens",
    "css variables",
    "--zui",
    "theme",
    "theming",
  ],
  "/preview/components": ["components", "ui", "catalog"],
  "/preview/hooks": ["hooks", "react hooks", "catalog"],
  "/preview/animations": ["animations", "motion", "framer motion", "catalog"],
  "/preview/typography": ["typography", "text", "styles", "catalog"],
  "/preview/typography/prose": [
    "Prose",
    "article",
    "MDX",
    "rich text",
    "content",
    "paragraph",
  ],
  "/preview/typography/links": ["TextLink", "anchor", "external", "navigation"],
  "/preview/typography/description-list": [
    "DescriptionList",
    "definition",
    "dl",
    "dt",
    "dd",
    "settings",
    "metadata",
  ],
  "/preview/typography/scale": [
    "typography",
    "font",
    "fluid",
    "scale",
    "tokens",
    "presets",
    "caption",
    "overline",
  ],
  "/preview/typography/accessibility": [
    "typography",
    "VisuallyHidden",
    "screen reader",
    "skip link",
    "Strong",
    "Emphasis",
    "Small",
  ],
  "/preview/charts": ["charts", "data visualization", "recharts", "catalog"],
  "https://github.com/ShubhamTiwari909/zentauri-ui": [
    "github",
    "repository",
    "repo",
    "source",
    "code",
    "issues",
  ],
};

function hookSlugFromHref(href: string): string | undefined {
  if (!href.startsWith(HOOK_SLUG_PREFIX)) {
    return undefined;
  }
  const slug = href.slice(HOOK_SLUG_PREFIX.length);
  return slug.length > 0 ? slug : undefined;
}

function hookMetaForHref(href: string) {
  const slug = hookSlugFromHref(href);
  if (!slug) {
    return undefined;
  }
  return HOOK_PREVIEW_REGISTRY.find((h) => h.slug === slug);
}

function pathKeywordTokens(href: string): string[] {
  return href.split("/").filter(Boolean);
}

function buildSiteSearchEntries(): SiteSearchEntryRecord[] {
  const byHref = new Map<string, SiteSearchEntryRecord>();

  for (const group of sidebarComponentsData) {
    for (const item of group.items) {
      if (byHref.has(item.href)) {
        continue;
      }
      const hookMeta = hookMetaForHref(item.href);
      const keywords = hookMeta
        ? [hookMeta.name, hookMeta.module, hookMeta.slug]
        : [...pathKeywordTokens(item.href), ...(navKeywords[item.href] ?? [])];
      byHref.set(item.href, {
        id: item.href,
        label: item.title,
        href: item.href,
        group: group.title,
        external: item.external,
        description: hookMeta?.description,
        keywords: keywords.length > 0 ? keywords : undefined,
      });
    }
  }

  for (const group of sidebarHooksData) {
    for (const item of group.items) {
      if (byHref.has(item.href)) {
        continue;
      }
      const hookMeta = hookMetaForHref(item.href);
      const keywords = hookMeta
        ? [hookMeta.name, hookMeta.module, hookMeta.slug]
        : pathKeywordTokens(item.href);
      byHref.set(item.href, {
        id: item.href,
        label: item.title,
        href: item.href,
        group: group.title,
        external: item.external,
        description: hookMeta?.description,
        keywords: keywords.length > 0 ? keywords : undefined,
      });
    }
  }

  for (const group of sidebarTypographyData) {
    for (const item of group.items) {
      if (byHref.has(item.href)) {
        continue;
      }
      byHref.set(item.href, {
        id: item.href,
        label: item.title,
        href: item.href,
        group: group.title,
        external: item.external,
        keywords: [
          ...pathKeywordTokens(item.href),
          ...(navKeywords[item.href] ?? []),
        ],
      });
    }
  }
  for (const group of sidebarAnimationsData) {
    for (const item of group.items) {
      if (byHref.has(item.href)) {
        continue;
      }
      byHref.set(item.href, {
        id: item.href,
        label: item.title,
        href: item.href,
        group: group.title,
        external: item.external,
        keywords: [
          ...pathKeywordTokens(item.href),
          ...(navKeywords[item.href] ?? []),
        ],
      });
    }
  }
  for (const group of sidebarChartsData) {
    for (const item of group.items) {
      if (byHref.has(item.href)) {
        continue;
      }
      byHref.set(item.href, {
        id: item.href,
        label: item.title,
        href: item.href,
        group: group.title,
        external: item.external,
        keywords: [
          ...pathKeywordTokens(item.href),
          ...(navKeywords[item.href] ?? []),
        ],
      });
    }
  }

  for (const nav of siteChromeNavItems) {
    const extra = navKeywords[nav.href];
    const existing = byHref.get(nav.href);
    if (existing) {
      byHref.set(nav.href, {
        ...existing,
        keywords: extra
          ? [...new Set([...(existing.keywords ?? []), ...extra])]
          : existing.keywords,
        external: nav.external ?? existing.external,
      });
      continue;
    }
    byHref.set(nav.href, {
      id: nav.href,
      label: nav.label,
      href: nav.href,
      group: "Site",
      external: nav.external,
      keywords: extra,
    });
  }

  return [...byHref.values()];
}

let cachedEntries: SiteSearchEntryRecord[] | undefined;

export function getSiteSearchEntries(): SiteSearchEntryRecord[] {
  if (!cachedEntries) {
    cachedEntries = buildSiteSearchEntries();
  }
  return cachedEntries;
}
