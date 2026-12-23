import { HOOK_PREVIEW_REGISTRY } from "@/lib/constants";
import {
  ANIMATION_PREVIEW_SLUGS,
  animationPreviewLabels,
} from "@/lib/animations-preview-registry";
import { SidebarNavGroup } from "./types";

function sortSidebarItems(groups: SidebarNavGroup[]): SidebarNavGroup[] {
  return groups.map((group) => ({
    ...group,
    items: [...group.items].sort((a, b) =>
      a.title.localeCompare(b.title, "en"),
    ),
  }));
}

const hookSidebarItems = HOOK_PREVIEW_REGISTRY.map(({ name, slug }) => ({
  title: name,
  href: `/preview/hooks/${slug}`,
}));

const sidebarGettingStartedData: SidebarNavGroup[] = sortSidebarItems([
  {
    title: "Getting Started",
    showCount: false,
    items: [
      {
        title: "Installation",
        href: "/preview/installation",
      },
      {
        title: "Design tokens",
        href: "/preview/tokens",
      },
      {
        title: "Components",
        href: "/preview/components",
      },
      {
        title: "Hooks",
        href: "/preview/hooks",
      },
      {
        title: "Animations",
        href: "/preview/animations",
      },
      {
        title: "Typography",
        href: "/preview/typography",
      },
      {
        title: "Charts",
        href: "/preview/charts",
      },
    ],
  },
]);

export const sidebarRecipeGroup: SidebarNavGroup = {
  title: "Recipes",
  showCount: false,
  items: [
    { title: "API Explorer", href: "/preview/recipes/api-explorer" },
    { title: "Account Recovery", href: "/preview/recipes/account-recovery" },
    { title: "Agent Workspace", href: "/preview/recipes/agent-workspace" },
    {
      title: "Analytics Dashboard",
      href: "/preview/recipes/analytics-dashboard",
    },
    {
      title: "Appointment Booking",
      href: "/preview/recipes/appointment-booking",
    },
    { title: "File Manager", href: "/preview/recipes/file-manager" },
    { title: "Filter Bar", href: "/preview/recipes/filter-bar" },
    { title: "Gallery Lightbox", href: "/preview/recipes/gallery-lightbox" },
    { title: "Inbox", href: "/preview/recipes/inbox" },
    { title: "Issue Triage", href: "/preview/recipes/issue-triage" },
    { title: "Live Job Monitor", href: "/preview/recipes/live-job-monitor" },
    { title: "Login and OTP", href: "/preview/recipes/login-otp" },
    { title: "Onboarding Wizard", href: "/preview/recipes/onboarding-wizard" },
    { title: "Saved Views", href: "/preview/recipes/saved-views" },
    { title: "Support Assistant", href: "/preview/recipes/support-assistant" },
    {
      title: "Workspace Settings",
      href: "/preview/recipes/workspace-settings",
    },
  ],
};

const sidebarRouteDataShared = [
  ...sidebarGettingStartedData,
  sidebarRecipeGroup,
];

const typographySidebarItems = [
  { title: "Editorial recipes", href: "/preview/typography/editorial" },
  { title: "Number formatting", href: "/preview/typography/number-formatting" },
  {
    title: "Highlighting and relevance",
    href: "/preview/typography/highlighting",
  },
  { title: "Truncation and expansion", href: "/preview/typography/truncation" },
  { title: "Prose and rich content", href: "/preview/typography/prose" },
  { title: "Text links", href: "/preview/typography/links" },
  { title: "Description lists", href: "/preview/typography/description-list" },
  { title: "Scale and presets", href: "/preview/typography/scale" },
  { title: "Accessible text", href: "/preview/typography/accessibility" },
  {
    title: "Heading",
    href: "/preview/typography/heading",
  },
  {
    title: "Paragraph",
    href: "/preview/typography/paragraph",
  },
  {
    title: "Lists",
    href: "/preview/typography/lists",
  },
  {
    title: "Blockquote",
    href: "/preview/typography/blockquote",
  },
  {
    title: "Inline",
    href: "/preview/typography/inline",
  },
  {
    title: "Code Block",
    href: "/preview/typography/code-block",
  },
];

export const sidebarTypographyData: SidebarNavGroup[] = sortSidebarItems([
  ...sidebarGettingStartedData,
  {
    title: "Typography",
    items: [...typographySidebarItems],
    showCount: true,
  },
  sidebarRecipeGroup,
]);

export const sidebarHooksData: SidebarNavGroup[] = sortSidebarItems([
  ...sidebarRouteDataShared,
  {
    title: "Hooks",
    items: [...hookSidebarItems],
    showCount: true,
  },
]);

const animationsSidebarItems = ANIMATION_PREVIEW_SLUGS.map((slug) => ({
  title: animationPreviewLabels[slug],
  href: `/preview/animations/${slug}`,
}));

export const sidebarAnimationsData: SidebarNavGroup[] = sortSidebarItems([
  ...sidebarRouteDataShared,
  {
    title: "Animations",
    items: [...animationsSidebarItems],
    showCount: true,
  },
]);

const chartsSidebarItems = [
  { title: "Activity Heatmap", href: "/preview/charts/activity-heatmap" },
  {
    title: "Line",
    href: "/preview/charts/line",
  },
  {
    title: "Bar",
    href: "/preview/charts/bar",
  },
  {
    title: "Stacked Bar",
    href: "/preview/charts/stacked-bar",
  },
  {
    title: "Area",
    href: "/preview/charts/area",
  },
  {
    title: "Radar",
    href: "/preview/charts/radar",
  },
  {
    title: "Scatter",
    href: "/preview/charts/scatter",
  },
  {
    title: "Bubble",
    href: "/preview/charts/bubble",
  },
  {
    title: "Funnel",
    href: "/preview/charts/funnel",
  },
  {
    title: "Pie",
    href: "/preview/charts/pie",
  },
];

export const sidebarChartsData: SidebarNavGroup[] = sortSidebarItems([
  ...sidebarRouteDataShared,
  {
    title: "Charts",
    items: [...chartsSidebarItems],
    showCount: true,
  },
]);

export const sidebarComponentGroups: SidebarNavGroup[] = sortSidebarItems([
  {
    title: "Motion Lab",
    showCount: true,
    items: [
      { title: "Glass Shatter", href: "/preview/components/glass-shatter" },
      { title: "Silk Page", href: "/preview/components/silk-page" },
      { title: "Flashlight Mode", href: "/preview/components/flashlight-mode" },
      { title: "Pour Scroll", href: "/preview/components/pour-scroll" },
      { title: "Pond Ripple", href: "/preview/components/pond-ripple" },
      { title: "Photo Trail", href: "/preview/components/photo-trail" },
      { title: "Sunset Scroll", href: "/preview/components/sunset-scroll" },
      { title: "Follow Text", href: "/preview/components/follow-text" },
      { title: "Book Flip", href: "/preview/components/book-flip" },
      { title: "Liquid Glass", href: "/preview/components/liquid-glass" },
    ],
  },
  {
    title: "Components",
    showCount: true,
    items: [
      { title: "Filter Builder", href: "/preview/components/filter-builder" },
      {
        title: "Accordion",
        href: "/preview/components/accordion",
      },
      {
        title: "Activity Feed",
        href: "/preview/components/activity-feed",
      },
      {
        title: "Alert",
        href: "/preview/components/alert",
      },
      {
        title: "API Endpoint Card",
        href: "/preview/components/api-endpoint-card",
      },
      {
        title: "Animated Number",
        href: "/preview/components/animated-number",
      },
      {
        title: "API Response Viewer",
        href: "/preview/components/api-response-viewer",
      },
      {
        title: "Audio Player",
        href: "/preview/components/audio-player",
      },
      {
        title: "Avatar",
        href: "/preview/components/avatar",
      },
      {
        title: "Badge",
        href: "/preview/components/badge",
      },
      {
        title: "Bento Grid",
        href: "/preview/components/bento-grid",
      },
      {
        title: "Bottom Navigation",
        href: "/preview/components/bottom-navigation",
      },
      {
        title: "Breadcrumb",
        href: "/preview/components/breadcrumb",
      },
      {
        title: "Buttons",
        href: "/preview/components/buttons",
      },
      {
        title: "Calendar",
        href: "/preview/components/calendar",
      },
      {
        title: "Card",
        href: "/preview/components/card",
      },
      {
        title: "Carousel",
        href: "/preview/components/carousel",
      },
      {
        title: "Change Impact Explorer",
        href: "/preview/components/change-impact-explorer",
      },
      {
        title: "Checkbox",
        href: "/preview/components/checkbox",
      },
      {
        title: "Circular Menu",
        href: "/preview/components/circular-menu",
      },
      {
        title: "Code Block",
        href: "/preview/components/code-block",
      },
      {
        title: "Code Diff",
        href: "/preview/components/code-diff",
      },
      {
        title: "Color Picker",
        href: "/preview/components/color-picker",
      },
      {
        title: "Combobox",
        href: "/preview/components/combobox",
      },
      {
        title: "Command palette",
        href: "/preview/components/command",
      },
      {
        title: "Confirmation Dialog",
        href: "/preview/components/confirmation-dialog",
      },
      {
        title: "Console Viewer",
        href: "/preview/components/console-viewer",
      },
      {
        title: "Context menu",
        href: "/preview/components/context-menu",
      },
      {
        title: "Conversation Thread",
        href: "/preview/components/conversation-thread",
      },
      {
        title: "Copy button",
        href: "/preview/components/copy-button",
      },
      {
        title: "DataTable",
        href: "/preview/components/data-table",
      },
      {
        title: "Date picker",
        href: "/preview/components/date-picker",
      },
      {
        title: "Decrypted Text",
        href: "/preview/components/decrypted-text",
      },
      {
        title: "Divider",
        href: "/preview/components/divider",
      },
      {
        title: "Drawer",
        href: "/preview/components/drawer",
      },
      {
        title: "Dropdown",
        href: "/preview/components/dropdown",
      },
      {
        title: "Dynamic stepper",
        href: "/preview/components/dynamic-stepper",
      },
      { title: "Electric Border", href: "/preview/components/electric-border" },
      {
        title: "Empty state",
        href: "/preview/components/empty-state",
      },
      {
        title: "File upload",
        href: "/preview/components/file-upload",
      },
      { title: "Form / Field", href: "/preview/components/field" },
      {
        title: "Gauge",
        href: "/preview/components/gauge",
      },
      {
        title: "Glass Card",
        href: "/preview/components/glass-card",
      },
      { title: "Grid", href: "/preview/components/grid" },
      {
        title: "Hash generator",
        href: "/preview/components/hash-generator",
      },
      {
        title: "HTTP Request Viewer",
        href: "/preview/components/http-request-viewer",
      },
      {
        title: "HTTP Status Badge",
        href: "/preview/components/http-status-badge",
      },
      {
        title: "Release Beacon",
        href: "/preview/components/release-beacon",
      },
      {
        title: "Image compare",
        href: "/preview/components/image-compare",
      },
      {
        title: "Input Group",
        href: "/preview/components/input-group",
      },
      {
        title: "Inputs",
        href: "/preview/components/inputs",
      },
      {
        title: "JSON Viewer",
        href: "/preview/components/json-viewer",
      },
      {
        title: "Kbd",
        href: "/preview/components/kbd",
      },
      {
        title: "Log Viewer",
        href: "/preview/components/log-viewer",
      },
      {
        title: "Marquee",
        href: "/preview/components/marquee",
      },
      {
        title: "Masked Heading",
        href: "/preview/components/masked-heading",
      },
      {
        title: "Mention Input",
        href: "/preview/components/mention-input",
      },
      {
        title: "Menubar",
        href: "/preview/components/menubar",
      },
      {
        title: "Modal",
        href: "/preview/components/modal",
      },
      {
        title: "Network Status",
        href: "/preview/components/network-status",
      },
      {
        title: "Month Picker",
        href: "/preview/components/month-picker",
      },
      {
        title: "Number Field",
        href: "/preview/components/number-field",
      },
      {
        title: "Rich Text Field",
        href: "/preview/components/rich-text-field",
      },
      {
        title: "Neural Graph",
        href: "/preview/components/neural-graph",
      },
      {
        title: "Orbit System",
        href: "/preview/components/orbit-system",
      },
      {
        title: "OTP input",
        href: "/preview/components/otp-input",
      },
      {
        title: "Package Install Command",
        href: "/preview/components/package-install-command",
      },
      {
        title: "Pagination",
        href: "/preview/components/pagination",
      },
      {
        title: "Permission system",
        href: "/preview/components/permission",
      },
      {
        title: "Password strength meter",
        href: "/preview/components/password-strength-meter",
      },
      {
        title: "Popover",
        href: "/preview/components/popover",
      },
      {
        title: "Product 3D",
        href: "/preview/components/product-3d",
      },
      {
        title: "Progress",
        href: "/preview/components/progress",
      },
      {
        title: "QR code generator",
        href: "/preview/components/qr-code",
      },
      {
        title: "QR code scanner",
        href: "/preview/components/qr-scanner",
      },
      {
        title: "Prompt Composer",
        href: "/preview/components/prompt-composer",
      },
      {
        title: "Radio group",
        href: "/preview/components/radio-group",
      },
      {
        title: "Rating",
        href: "/preview/components/rating",
      },
      { title: "Reaction Bar", href: "/preview/components/reaction-bar" },
      {
        title: "Request Timeline Viewer",
        href: "/preview/components/request-timeline-viewer",
      },
      {
        title: "Resizable Panels",
        href: "/preview/components/resizable-panels",
      },
      {
        title: "Scroll area",
        href: "/preview/components/scroll-area",
      },
      {
        title: "Scroll Expand",
        href: "/preview/components/scroll-expand",
      },
      {
        title: "Search",
        href: "/preview/components/search",
      },
      {
        title: "Secret reveal",
        href: "/preview/components/secret-reveal",
      },
      {
        title: "Select",
        href: "/preview/components/select",
      },
      {
        title: "Short Video Feed",
        href: "/preview/components/short-video-feed",
      },
      {
        title: "Skeleton",
        href: "/preview/components/skeleton",
      },
      {
        title: "Slide to Complete",
        href: "/preview/components/slide-to-complete",
      },
      {
        title: "Kanban Board",
        href: "/preview/components/kanban-board",
      },
      {
        title: "Timeline Scrubber",
        href: "/preview/components/timeline-scrubber",
      },
      {
        title: "Sortable list",
        href: "/preview/components/sortable-list",
      },
      {
        title: "Speech Recognition",
        href: "/preview/components/speech-recognition",
      },
      {
        title: "Speech Synthesizer",
        href: "/preview/components/speech-synthesizer",
      },
      {
        title: "Split button",
        href: "/preview/components/split-button",
      },
      {
        title: "Slider",
        href: "/preview/components/slider",
      },
      {
        title: "Sidebar",
        href: "/preview/components/sidebar",
      },
      {
        title: "Source Citation",
        href: "/preview/components/source-citation",
      },
      {
        title: "Spinner",
        href: "/preview/components/spinner",
      },
      { title: "Story Viewer", href: "/preview/components/story-viewer" },
      { title: "Swipe Actions", href: "/preview/components/swipe-actions" },
      {
        title: "Table",
        href: "/preview/components/table",
      },
      {
        title: "Tag Input",
        href: "/preview/components/tag-input",
      },
      {
        title: "Tabs",
        href: "/preview/components/tabs",
      },
      {
        title: "Terminal Emulator",
        href: "/preview/components/terminal-emulator",
      },
      {
        title: "Time Field",
        href: "/preview/components/time-field",
      },
      {
        title: "Time Travel Inspector",
        href: "/preview/components/time-travel-inspector",
      },
      {
        title: "Timeline",
        href: "/preview/components/timeline",
      },
      {
        title: "Toast",
        href: "/preview/components/toast",
      },
      {
        title: "Toggle Group",
        href: "/preview/components/toggle-group",
      },
      {
        title: "Toggle",
        href: "/preview/components/toggle",
      },
      {
        title: "Tool Approval Card",
        href: "/preview/components/tool-approval-card",
      },
      {
        title: "Tool Run Card",
        href: "/preview/components/tool-run-card",
      },
      {
        title: "Toolbar",
        href: "/preview/components/toolbar",
      },
      {
        title: "Tooltip",
        href: "/preview/components/tooltip",
      },
      {
        title: "Tree view",
        href: "/preview/components/tree-view",
      },
      {
        title: "Typing indicator",
        href: "/preview/components/typing-indicator",
      },
      {
        title: "Validation Summary",
        href: "/preview/components/validation-summary",
      },
      {
        title: "Response Actions",
        href: "/preview/components/response-actions",
      },
      {
        title: "Streaming Response",
        href: "/preview/components/streaming-response",
      },
      {
        title: "Date Time Picker",
        href: "/preview/components/date-time-picker",
      },
      {
        title: "Availability Picker",
        href: "/preview/components/availability-picker",
      },
      { title: "Agenda List", href: "/preview/components/agenda-list" },
      { title: "Upload Queue", href: "/preview/components/upload-queue" },
      {
        title: "Visual Preset Picker",
        href: "/preview/components/visual-preset-picker",
      },
      { title: "Wheel Picker", href: "/preview/components/wheel-picker" },
      {
        title: "Wizard",
        href: "/preview/components/wizard",
      },
    ],
  },
  {
    title: "Intl & Time",
    showCount: true,
    items: [
      {
        title: "Relative Time",
        href: "/preview/components/relative-time",
      },
      {
        title: "Timezone Select",
        href: "/preview/components/timezone-select",
      },
      {
        title: "World Clock",
        href: "/preview/components/world-clock",
      },
    ],
  },
]);

export const sidebarComponentsData: SidebarNavGroup[] = [
  ...sidebarRouteDataShared,
  ...sidebarComponentGroups,
];
