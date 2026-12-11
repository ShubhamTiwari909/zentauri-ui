"use client";

import { useState } from "react";
import {
  FilterBuilder,
  matchesFilter,
  type FilterGroup,
} from "@zentauri-ui/zentauri-components/ui/filter-builder";

const fields = [
  { id: "title", label: "Title" },
  {
    id: "status",
    label: "Status",
    options: [
      { value: "open", label: "Open" },
      { value: "closed", label: "Closed" },
    ],
  },
];

const issues = [
  { title: "Restore saved filters", status: "open" },
  { title: "Review mobile spacing", status: "open" },
  { title: "Review empty states", status: "closed" },
];

const initial: FilterGroup = {
  id: "example",
  kind: "group",
  combinator: "and",
  children: [
    {
      id: "status",
      kind: "rule",
      field: "status",
      operator: "equals",
      value: "open",
    },
  ],
};

export function FilterBuilderDemo() {
  const [filters, setFilters] = useState(initial);
  const visible = issues.filter((issue) =>
    matchesFilter(filters, (field) =>
      field === "status" ? issue.status : issue.title,
    ),
  );
  return (
    <div data-preview-demo className="space-y-4">
      <FilterBuilder
        fields={fields}
        value={filters}
        onValueChange={setFilters}
      />
      <p role="status" className="text-sm font-medium">
        {visible.length} of {issues.length} issues
      </p>
      {visible.length > 0 && (
        <ul className="divide-y divide-current/15 text-sm">
          {visible.map((issue) => (
            <li
              key={issue.title}
              className="flex flex-wrap justify-between gap-2 py-2"
            >
              <span>{issue.title}</span>
              <span className="capitalize opacity-75">{issue.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
