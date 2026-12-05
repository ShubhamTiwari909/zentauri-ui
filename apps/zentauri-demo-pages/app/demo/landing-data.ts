export const demoRoutes = [
  {
    slug: "dashboard",
    label: "Analytics Dashboard",
    description:
      "Explore sample orders with shared filters, charts, and a sortable table.",
    keywords: ["analytics", "orders", "date filters", "charts"],
    appearance: "gradient-pink",
  },
  {
    slug: "workspace-settings",
    label: "Workspace Settings",
    description:
      "Edit workspace preferences, see drafts save, and preview owner and viewer permissions.",
    keywords: ["settings", "autosave", "permissions", "forms"],
    appearance: "gradient-teal",
  },
  {
    slug: "live-job-monitor",
    label: "Live Job Monitor",
    description:
      "Stream job progress and logs, retry a failed run, and explore activity by time of day.",
    keywords: ["live logs", "job progress", "SSE", "heatmap"],
    appearance: "gradient-blue",
  },
] as const;
