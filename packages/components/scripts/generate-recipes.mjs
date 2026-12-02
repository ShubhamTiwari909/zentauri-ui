import { readFileSync, writeFileSync } from "node:fs";

const recipes = {
  "filter-bar": {
    description:
      "Filter an orders table by an inclusive date range and multiple statuses. Remove individual filters, clear all, and preserve filters when no orders match.",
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
