import { siteChromeNavItems } from "@/components/common/site-chrome-nav";
import {
  sidebarAnimationsData,
  sidebarComponentsData,
  sidebarHooksData,
  sidebarTypographyData,
  sidebarChartsData,
} from "@/components/sidebar/sidebar-data";
import { HOOK_PREVIEW_REGISTRY } from "@/lib/constants";
import { libraryGuideLinks } from "@/lib/library-guides";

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
  "/preview/recipes/appointment-booking": [
    "appointment booking",
    "meeting scheduler",
    "book a consultation",
    "schedule an interview",
    "reserve a time slot",
  ],
  "/preview/recipes/support-assistant": [
    "support assistant",
    "AI response tools",
    "chat with citations",
    "stream replies with feedback",
  ],
  "/preview/recipes/account-recovery": [
    "account recovery",
    "forgot password",
    "reset password",
    "expired reset link",
  ],
  "/preview/recipes/onboarding-wizard": [
    "onboarding wizard",
    "multi step form",
    "workspace setup",
    "review form",
  ],
  "/preview/recipes/login-otp": [
    "passwordless login",
    "email sign in",
    "verify one time password",
    "resend otp",
  ],
  "/preview/recipes/api-explorer": [
    "api explorer",
    "inspect HTTP requests",
    "debug API responses",
    "http status codes",
  ],
  "/preview/components/response-actions": [
    "response actions",
    "copy AI reply",
    "retry generation",
    "stop streaming",
    "rate an answer",
    "thumbs up feedback",
  ],
  "/preview/components/streaming-response": [
    "streaming response",
    "stream rich text",
    "AI answer citations",
    "plain text fallback",
    "render assistant messages",
  ],
  "/preview/components/date-time-picker": [
    "date time picker",
    "datetime local",
    "schedule in a time zone",
    "daylight saving time",
    "zoned date time",
  ],
  "/preview/components/availability-picker": [
    "availability picker",
    "choose a time slot",
    "appointment slots",
    "booking availability",
    "schedule a meeting",
  ],
  "/preview/components/agenda-list": [
    "agenda list",
    "daily schedule",
    "upcoming meetings",
    "list appointments",
    "event agenda",
  ],
  "/preview/components/validation-summary": [
    "validation summary",
    "form errors",
    "jump to invalid fields",
    "error summary",
  ],
  "/preview/components/upload-queue": [
    "batch upload",
    "cancel upload",
    "retry file uploads",
    "upload progress",
  ],
  "/preview/recipes/file-manager": [
    "file browser",
    "organize files",
    "folder uploads",
  ],
  "/preview/components/toggle": ["switch"],
  "/preview/components/breadcrumb": ["breadcrumbs"],
  "/preview/components/data-table": [
    "data grid",
    "server-side pagination",
    "remote sorting",
    "server side data table",
  ],
  "/preview/components/combobox": ["autocomplete"],
  "/preview/recipes/live-job-monitor": [
    "live job monitor",
    "worker logs",
    "retry failed job",
    "job progress",
  ],
  "/preview/recipes/analytics-dashboard": [
    "dashboard",
    "sales dashboard",
    "analytics dashboard",
    "order analytics",
  ],
  "/preview/recipes/workspace-settings": [
    "workspace settings",
    "autosave preferences",
    "role based settings",
  ],
  "/preview/components/release-beacon": [
    "deployment success",
    "release status",
    "release confirmation",
  ],
  "/preview/components/filter-builder": [
    "advanced search",
    "nested filters",
    "number range",
    "date filters",
    "empty values",
    "AND OR rules",
  ],
  "/preview/recipes/issue-triage": [
    "issue tracker",
    "saved filters",
    "table and board",
  ],
  "/preview/components/rich-text-field": [
    "wysiwyg",
    "rich text editor",
    "format text",
    "document JSON",
  ],
  "/preview/components/story-viewer": [
    "timed story slideshow",
    "segmented autoplay media",
    "product walkthrough",
  ],
  "/preview/components/swipe-actions": [
    "reveal row actions on swipe",
    "swipe to archive message",
    "mobile inbox actions",
  ],
  "/preview/components/reaction-bar": [
    "add emoji reactions to messages",
    "reaction counts and toggles",
    "chat emoji reaction picker",
  ],
  "/preview/components/wheel-picker": [
    "scrolling wheel time picker",
    "select duration with scroll wheel",
    "spin wheel listbox",
  ],
  "/preview/components/short-video-feed": [
    "vertical short video feed",
    "swipe through short videos",
    "scroll snap video clips",
  ],
  "/preview/components/visual-preset-picker": [
    "select visual preset thumbnails",
    "theme swatch chooser",
    "choose photo filter preview",
  ],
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

  "/preview/components/bottom-navigation": [
    "mobile bottom nav",
    "bottom tabs",
    "app dock",
    "safe area navigation",
  ],
  "/preview/components/menubar": [
    "application menu",
    "file edit view",
    "desktop menus",
    "keyboard menu commands",
  ],
  "/preview/components/month-picker": [
    "billing month",
    "month range",
    "reporting period",
    "month only date picker",
  ],
  "/preview/components/toggle-group": [
    "segmented control",
    "select view",
    "single select buttons",
    "multiple toggle buttons",
  ],
  "/preview/components/mention-input": [
    "mention teammate",
    "autocomplete @",
    "async mentions",
    "tag users in a comment",
  ],
  "/preview/components/input-group": [
    "input prefix",
    "input suffix",
    "inline action",
    "copy api endpoint",
  ],
  "/preview/components/tool-run-card": [
    "agent run inspector",
    "tool status",
    "execution trace",
    "tool inputs and outputs",
  ],
  "/preview/components/prompt-composer": [
    "chat input with attachments",
    "write and send a prompt",
    "stop streaming a response",
  ],
  "/preview/components/conversation-thread": [
    "stream chat messages",
    "render assistant transcript",
    "follow streaming replies",
  ],
  "/preview/components/tool-approval-card": [
    "review agent tool call",
    "approve or deny a tool action",
    "human in the loop approval",
  ],
  "/preview/components/source-citation": [
    "inline source citation",
    "show references for an answer",
    "numbered citations",
  ],
  "/preview/components/time-field": [
    "pick an appointment time",
    "time input with min max",
    "book a pickup time",
  ],
  "/preview/components/color-picker": [
    "pick a theme color",
    "hex color input with swatches",
    "preview a design token",
  ],
  "/preview/components/number-field": [
    "quantity",
    "spinbutton",
    "number input",
    "numeric field",
    "stepper",
  ],
  "/preview/recipes/agent-workspace": [
    "AI support workspace",
    "streaming chat",
    "tool approvals",
    "cited sources",
  ],
  "/preview/hooks/use-scroll-anchor": [
    "scroll to bottom",
    "follow chat messages",
    "pin build logs",
  ],
  "/preview/hooks/use-abortable-task": [
    "cancel an async request",
    "retry a failed task",
    "abort fetch",
  ],
  "/preview/hooks/use-autosave": [
    "autosave draft",
    "debounced draft saving",
    "retry a failed save",
  ],
  "/preview/hooks/use-event-source": [
    "server sent events",
    "stream job progress",
    "subscribe to SSE",
  ],
  "/preview/animations/list-presence": [
    "animate filter chips",
    "animate list insertion and removal",
  ],
  "/preview/animations/shared-layout-transition": [
    "animate active tab indicator",
    "shared layout id",
  ],
  "/preview/animations/auto-height-collapse": [
    "animate dynamic content height",
    "expand tool output",
  ],
  "/preview/animations/status-transition": [
    "animate save status",
    "swap loading and success indicators",
  ],
  "/preview/recipes/filter-bar": [
    "filterable orders table",
    "date range and status filters",
    "removable filters",
    "clear all filters",
  ],
  "/preview/components/tag-input": [
    "paste email addresses",
    "bulk invite",
    "token field",
    "chips input",
  ],
  "/preview/components/confirmation-dialog": [
    "alert dialog",
    "async delete",
    "destructive action",
    "confirm delete",
    "prevent accidental deletion",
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
    "design system",
    "foundations",
    "spacing scale",
    "type scale",
    "color swatches",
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
  "/preview/charts/activity-heatmap": [
    "contribution calendar",
    "daily deployment activity",
  ],
  "/preview/components/kanban-board": [
    "kanban",
    "task board",
    "move card between columns",
  ],
  "/preview/components/timeline-scrubber": [
    "video seek bar",
    "chapter preview",
  ],
  "/preview/recipes/inbox": ["support inbox", "notification detail pane"],
  "/preview/recipes/saved-views": ["save filters", "share filtered orders"],
  "/preview/recipes/gallery-lightbox": ["image zoom", "thumbnail to lightbox"],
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

  for (const guide of libraryGuideLinks) {
    byHref.set(guide.href, { ...guide, id: guide.href, group: "Guides" });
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
