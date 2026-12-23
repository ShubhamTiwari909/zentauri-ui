import { readFileSync, writeFileSync } from "node:fs";

const recipes = {
  "appointment-booking": {
    description:
      "Find a consultation across time zones, reserve a slot and manage your bookings in a local agenda.",
    tasks: [
      "appointment booking",
      "meeting scheduler",
      "book a consultation",
      "schedule an interview",
      "reserve a time slot",
    ],
    componentDependencies: [
      "date-time-picker",
      "availability-picker",
      "agenda-list",
      "buttons",
    ],
    hookDependencies: [],
    peerDependencies: [],
    docsPath: "/preview/recipes/appointment-booking",
    code: readFileSync(
      new URL("../cli/recipes/appointment-booking.tsx", import.meta.url),
      "utf8",
    ),
  },
  "support-assistant": {
    description:
      "Compose a support chat with streamed replies, numbered sources, plain text and per-answer feedback.",
    tasks: [
      "support assistant",
      "AI response tools",
      "chat with citations",
      "stream replies with feedback",
    ],
    componentDependencies: [
      "buttons",
      "conversation-thread",
      "prompt-composer",
      "streaming-response",
      "response-actions",
    ],
    hookDependencies: [],
    peerDependencies: ["react-icons"],
    docsPath: "/preview/recipes/support-assistant",
    code: readFileSync(
      new URL("../cli/recipes/support-assistant.tsx", import.meta.url),
      "utf8",
    ),
  },
  "account-recovery": {
    description:
      "Walk through a password reset, handle an expired link and confirm a replacement password.",
    tasks: [
      "account recovery",
      "forgot password",
      "reset password",
      "expired reset link",
    ],
    componentDependencies: ["buttons", "inputs"],
    hookDependencies: [],
    peerDependencies: [],
    docsPath: "/preview/recipes/account-recovery",
    code: readFileSync(
      new URL("../cli/recipes/account-recovery.tsx", import.meta.url),
      "utf8",
    ),
  },
  "onboarding-wizard": {
    description:
      "Set up a profile and workspace in three steps with inline validation and a final review.",
    tasks: [
      "onboarding wizard",
      "multi step form",
      "workspace setup",
      "review form",
    ],
    componentDependencies: ["inputs", "wizard", "buttons"],
    hookDependencies: [],
    peerDependencies: [],
    docsPath: "/preview/recipes/onboarding-wizard",
    code: readFileSync(
      new URL("../cli/recipes/onboarding-wizard.tsx", import.meta.url),
      "utf8",
    ),
  },
  "login-otp": {
    description:
      "Try passwordless sign-in with an email address and a six-digit demo code.",
    tasks: [
      "passwordless login",
      "email sign in",
      "verify one time password",
      "resend otp",
    ],
    componentDependencies: ["inputs", "otp-input", "buttons"],
    hookDependencies: [],
    peerDependencies: [],
    docsPath: "/preview/recipes/login-otp",
    code: readFileSync(
      new URL("../cli/recipes/login-otp.tsx", import.meta.url),
      "utf8",
    ),
  },
  "api-explorer": {
    description:
      "Inspect HTTP requests, response headers, status codes and timing using local job fixtures.",
    tasks: [
      "api explorer",
      "inspect HTTP requests",
      "debug API responses",
      "http status codes",
    ],
    componentDependencies: [
      "api-endpoint-card",
      "http-request-viewer",
      "api-response-viewer",
      "json-viewer",
      "buttons",
    ],
    hookDependencies: [],
    peerDependencies: ["react-icons"],
    docsPath: "/preview/recipes/api-explorer",
    code: readFileSync(
      new URL("../cli/recipes/api-explorer.tsx", import.meta.url),
      "utf8",
    ),
  },
  "file-manager": {
    description:
      "Select a folder, move files and upload new ones with per-file progress. Transfers are simulated locally and files never leave this browser.",
    tasks: ["file manager", "browse folders", "move files", "folder uploads"],
    componentDependencies: [
      "upload-queue",
      "buttons",
      "tree-view",
      "breadcrumb",
      "context-menu",
    ],
    peerDependencies: ["react-icons"],
    docsPath: "/preview/recipes/file-manager",
    code: readFileSync(
      new URL("../cli/recipes/file-manager.tsx", import.meta.url),
      "utf8",
    ),
  },
  "live-job-monitor": {
    description:
      "Track catalog indexing with progress updates, searchable worker logs and a retry action.",
    tasks: [
      "live job monitor",
      "worker logs",
      "retry failed job",
      "job progress",
    ],
    componentDependencies: [
      "buttons",
      "card",
      "log-viewer",
      "progress",
      "tool-run-card",
    ],
    hookDependencies: [],
    peerDependencies: [],
    docsPath: "/preview/recipes/live-job-monitor",
    code: readFileSync(
      new URL("../cli/recipes/live-job-monitor.tsx", import.meta.url),
      "utf8",
    ),
  },
  "analytics-dashboard": {
    description:
      "Explore daily revenue, average order value and sortable orders with one shared date range.",
    tasks: [
      "dashboard",
      "sales dashboard",
      "analytics dashboard",
      "order analytics",
    ],
    componentDependencies: [
      "buttons",
      "date-picker",
      "data-table",
      "charts/bar",
    ],
    hookDependencies: [],
    peerDependencies: ["recharts"],
    docsPath: "/preview/recipes/analytics-dashboard",
    code: readFileSync(
      new URL("../cli/recipes/analytics-dashboard.tsx", import.meta.url),
      "utf8",
    ),
  },
  "workspace-settings": {
    description:
      "Autosave a workspace name and weekly digest preference, preview viewer access and confirm a reset.",
    tasks: [
      "workspace settings",
      "autosave preferences",
      "role based settings",
    ],
    componentDependencies: [
      "buttons",
      "card",
      "confirmation-dialog",
      "field",
      "inputs",
      "toggle",
    ],
    hookDependencies: ["useAutosave"],
    peerDependencies: [],
    docsPath: "/preview/recipes/workspace-settings",
    code: readFileSync(
      new URL("../cli/recipes/workspace-settings.tsx", import.meta.url),
      "utf8",
    ),
  },
  "issue-triage": {
    description:
      "Triage issues in a table or board, share filters through the URL, save named views locally, and edit a rich text description.",
    tasks: [
      "issue triage",
      "issue tracker",
      "switch between table and board",
      "edit issue details",
    ],
    componentDependencies: [
      "buttons",
      "drawer",
      "filter-builder",
      "data-table",
      "kanban-board",
      "rich-text-field",
    ],
    hookDependencies: ["useLocalStorage", "useQueryState"],
    peerDependencies: [
      "react-icons",
      "@tiptap/core",
      "@tiptap/extension-code-block-lowlight",
      "@tiptap/extension-link",
      "@tiptap/extension-mathematics",
      "@tiptap/pm",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "@tiptap/static-renderer",
      "katex",
      "lowlight",
    ],
    docsPath: "/preview/recipes/issue-triage",
    code: readFileSync(
      new URL("../cli/recipes/issue-triage.tsx", import.meta.url),
      "utf8",
    ),
  },
  "gallery-lightbox": {
    description:
      "Expand a gallery thumbnail into a keyboard-accessible viewer using a shared layout transition.",
    tasks: [
      "gallery lightbox",
      "image zoom transition",
      "thumbnail to lightbox",
    ],
    componentDependencies: ["animations/shared-layout-transition"],
    hookDependencies: ["usePanZoom", "usePrefersReducedMotion"],
    peerDependencies: ["framer-motion", "react-icons"],
    docsPath: "/preview/recipes/gallery-lightbox",
    code: readFileSync(
      new URL("../cli/recipes/gallery-lightbox.tsx", import.meta.url),
      "utf8",
    ),
  },
  "saved-views": {
    description:
      "Save named order filters and sorting, with shareable URLs and browser history.",
    tasks: ["saved views", "share URL filters", "save filters and sorting"],
    componentDependencies: ["data-table"],
    hookDependencies: ["useLocalStorage", "useQueryState"],
    peerDependencies: ["react-icons"],
    docsPath: "/preview/recipes/saved-views",
    code: readFileSync(
      new URL("../cli/recipes/saved-views.tsx", import.meta.url),
      "utf8",
    ),
  },
  inbox: {
    description:
      "Compose a responsive support inbox with unread filters, bulk selection and a persistent detail pane.",
    tasks: ["support inbox", "split inbox", "notification detail pane"],
    componentDependencies: ["checkbox", "drawer", "resizable-panels"],
    hookDependencies: ["useMediaQuery", "useSelection"],
    peerDependencies: ["react-icons"],
    docsPath: "/preview/recipes/inbox",
    code: readFileSync(
      new URL("../cli/recipes/inbox.tsx", import.meta.url),
      "utf8",
    ),
  },
  "agent-workspace": {
    description:
      "Compose a responsive agent workspace with streaming chat, file attachments, human approval of tool calls, and linked sources.",
    tasks: [
      "agent workspace",
      "build an agent workspace",
      "agent chat with tool approvals",
      "stream chat with tool approvals and citations",
      "build an AI support workspace",
      "review tool calls in an assistant conversation",
    ],
    componentDependencies: [
      "sidebar",
      "prompt-composer",
      "conversation-thread",
      "tool-approval-card",
      "source-citation",
    ],
    docsPath: "/preview/recipes/agent-workspace",
    code: readFileSync(
      new URL("../cli/recipes/agent-workspace.tsx", import.meta.url),
      "utf8",
    ),
  },
  "filter-bar": {
    description:
      "Filter an orders table by an inclusive date range and multiple statuses. Remove individual filters, clear all, and share the active filters through the URL.",
    tasks: [
      "filter bar",
      "filterable orders table",
      "filter orders by date range",
      "filter orders by date range and multiple statuses",
      "orders dashboard filters",
      "date range and status filters",
      "removable filters",
      "clear all filters",
      "filter table by date and status",
    ],
    componentDependencies: ["buttons", "combobox", "data-table", "date-picker"],
    hookDependencies: ["useQueryState"],
    docsPath: "/preview/recipes/filter-bar",
    code: readFileSync(
      new URL("../cli/recipes/filter-bar.tsx", import.meta.url),
      "utf8",
    ),
  },
};

writeFileSync(
  new URL("../cli/recipes.json", import.meta.url),
  `${JSON.stringify(recipes, null, 2)}\n`,
);
