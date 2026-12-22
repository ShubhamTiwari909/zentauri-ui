"use client";

import { useEffect, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  FilterBuilder,
  matchesFilter,
  parseFilterGroup,
  type FilterGroup,
} from "@zentauri-ui/zentauri-components/ui/filter-builder";
import { fields, initial, records, readRecord } from "./records";

export function FilterBuilderDemo() {
  const [filters, setFilters] = useState(initial);
  const [remote, setRemote] = useState(false);
  const [response, setResponse] = useState<{
    query: FilterGroup;
    rows: typeof records | null;
  }>();
  const valid = !!parseFilterGroup(JSON.stringify(filters), fields);
  useEffect(() => {
    if (!remote || !valid) return;
    const controller = new AbortController();
    async function load() {
      try {
        const result = await fetch("/api/demo-filters", {
          method: "POST",
          body: JSON.stringify(filters),
          signal: controller.signal,
        });
        if (!result.ok) throw new Error("Filter request failed");
        const rows: typeof records = await result.json();
        if (!controller.signal.aborted) setResponse({ query: filters, rows });
      } catch {
        if (!controller.signal.aborted)
          setResponse({ query: filters, rows: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [filters, remote, valid]);
  const local = records.filter((row) =>
    matchesFilter(filters, (field) => readRecord(row, field), fields),
  );
  const visible = remote
    ? response?.query === filters
      ? response.rows
      : undefined
    : local;
  return (
    <div data-preview-demo className="min-w-0 space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          appearance={remote ? "outline" : "default"}
          aria-pressed={!remote}
          onClick={() => setRemote(false)}
        >
          Local
        </Button>
        <Button
          size="sm"
          appearance={remote ? "default" : "outline"}
          aria-pressed={remote}
          onClick={() => {
            setResponse(undefined);
            setRemote(true);
            setFilters({ ...filters });
          }}
        >
          Server
        </Button>
        <Button
          size="sm"
          appearance="ghost"
          onClick={() => setFilters({ ...initial })}
        >
          Reset filters
        </Button>
      </div>
      <FilterBuilder
        fields={fields}
        value={filters}
        onValueChange={setFilters}
      />
      <p role="status" className="text-sm font-medium">
        {!valid
          ? "Check the filter values."
          : visible === undefined
            ? "Loading matches…"
            : visible === null
              ? "Request failed. Choose Server to retry."
              : `${visible.length} of ${records.length} records`}
      </p>
      {valid && visible && (
        <ul className="divide-y divide-current/15 text-sm">
          {visible.map((row) => (
            <li
              key={row.title}
              className="flex flex-wrap justify-between gap-2 py-3"
            >
              <span className="font-medium">{row.title}</span>
              <span className="tabular-nums">
                ${row.amount} · {row.due ?? "No due date"} · {row.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
