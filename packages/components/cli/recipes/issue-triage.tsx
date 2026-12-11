"use client";

import { useSyncExternalStore, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  DataTable,
  type DataTableColumn,
} from "@zentauri-ui/zentauri-components/ui/data-table";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@zentauri-ui/zentauri-components/ui/drawer";
import {
  KanbanBoard,
  type KanbanMove,
} from "@zentauri-ui/zentauri-components/ui/kanban-board";
import {
  FilterBuilder,
  emptyFilterGroup,
  matchesFilter,
  parseFilterGroup,
  type FilterField,
} from "@zentauri-ui/zentauri-components/ui/filter-builder";
import {
  RichTextField,
  type RichTextValue,
} from "@zentauri-ui/zentauri-components/ui/rich-text-field";
import { RichTextContent } from "@zentauri-ui/zentauri-components/ui/rich-text-field/content";
import { parseRichTextValue } from "@zentauri-ui/zentauri-components/ui/rich-text-field/document";
import { useLocalStorage } from "@zentauri-ui/zentauri-components/hooks/useLocalStorage";
import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";

const statuses = [
  { value: "triage", label: "Triage" },
  { value: "in-progress", label: "In progress" },
  { value: "done", label: "Done" },
] as const;

const priorities = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
] as const;

const fields: readonly FilterField[] = [
  { id: "title", label: "Title" },
  { id: "status", label: "Status", options: statuses },
  { id: "priority", label: "Priority", options: priorities },
  { id: "owner", label: "Owner" },
];

type Issue = {
  id: string;
  title: string;
  status: (typeof statuses)[number]["value"];
  priority: (typeof priorities)[number]["value"];
  owner: string;
  description: RichTextValue;
};

function description(text: string): RichTextValue {
  return {
    version: 1,
    document: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    },
  };
}

const initialIssues: Issue[] = [
  {
    id: "ZUI-42",
    title: "Restore saved filters",
    status: "triage",
    priority: "high",
    owner: "Asha",
    description: description(
      "Restore the selected filters when someone returns from an issue.",
    ),
  },
  {
    id: "ZUI-43",
    title: "Review mobile spacing",
    status: "in-progress",
    priority: "normal",
    owner: "Dev",
    description: description("Check the details panel at 320 and 390 pixels."),
  },
  {
    id: "ZUI-44",
    title: "Add keyboard shortcuts",
    status: "triage",
    priority: "normal",
    owner: "Mira",
    description: description(
      "Document how to navigate records and close the details panel.",
    ),
  },
  {
    id: "ZUI-45",
    title: "Update empty states",
    status: "done",
    priority: "low",
    owner: "Asha",
    description: description("Give filtered results a clear recovery action."),
  },
  {
    id: "ZUI-46",
    title: "Align table and board counts",
    status: "in-progress",
    priority: "high",
    owner: "Mira",
    description: description("Apply the same filter expression in both views."),
  },
];

type SavedView = { name: string; filters: string; layout: "table" | "board" };

function restoreIssues(stored: unknown): Issue[] {
  if (!Array.isArray(stored)) return initialIssues;
  const remaining = new Map(initialIssues.map((issue) => [issue.id, issue]));
  const restored: Issue[] = [];
  for (const record of stored as unknown[]) {
    if (!record || typeof record !== "object" || !("id" in record)) continue;
    const original =
      typeof record.id === "string" ? remaining.get(record.id) : undefined;
    if (!original) continue;
    remaining.delete(original.id);
    const status = statuses.find(
      ({ value }) => "status" in record && value === record.status,
    );
    const content =
      "description" in record ? parseRichTextValue(record.description) : null;
    restored.push({
      ...original,
      status: status?.value ?? original.status,
      description: content ?? original.description,
    });
  }
  return [...restored, ...remaining.values()];
}

function restoreViews(stored: unknown): SavedView[] {
  if (!Array.isArray(stored)) return [];
  return (stored as unknown[]).filter(
    (view): view is SavedView =>
      !!view &&
      typeof view === "object" &&
      "name" in view &&
      typeof view.name === "string" &&
      !!view.name.trim() &&
      "filters" in view &&
      typeof view.filters === "string" &&
      "layout" in view &&
      (view.layout === "table" || view.layout === "board"),
  );
}

const subscribe = () => () => {};

export default function IssueTriage() {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? (
    <IssueWorkspace />
  ) : (
    <p role="status" className="text-sm">
      Loading workspace…
    </p>
  );
}

function IssueWorkspace() {
  const [query, setQuery] = useQueryState("filters", {
    preserveHistoryState: false,
  });
  const [view, setView] = useQueryState("view", {
    preserveHistoryState: false,
  });
  const [storedIssues, setIssues] = useLocalStorage<unknown>(
    "zentauri-issue-triage-issues-v1",
    initialIssues,
  );
  const [storedViews, setSaved] = useLocalStorage<unknown>(
    "zentauri-issue-triage-views-v1",
    [],
  );
  const [name, setName] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const issues = restoreIssues(storedIssues);
  const saved = restoreViews(storedViews);
  const layout = view === "board" ? "board" : "table";
  const parsed = query ? parseFilterGroup(query, fields) : emptyFilterGroup;
  const filter = parsed ?? emptyFilterGroup;
  const visible = issues.filter((issue) =>
    matchesFilter(filter, (field) => {
      if (field === "status") return issue.status;
      if (field === "priority") return issue.priority;
      return field === "owner" ? issue.owner : issue.title;
    }),
  );
  const issue = issues.find((item) => item.id === active);
  const columns: DataTableColumn<Issue>[] = [
    {
      id: "title",
      header: "Issue",
      accessor: "title",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setActive(row.id)}
          className="max-w-full break-words text-start font-semibold underline-offset-4 hover:underline"
        >
          <span className="me-2 font-mono text-xs font-normal opacity-70">
            {row.id}
          </span>
          {row.title}
        </button>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessor: "status",
      cell: ({ row }) =>
        statuses.find((status) => status.value === row.status)?.label,
    },
    {
      id: "priority",
      header: "Priority",
      accessor: "priority",
      cell: ({ row }) =>
        priorities.find((priority) => priority.value === row.priority)?.label,
    },
    { id: "owner", header: "Owner", accessor: "owner" },
  ];

  function moveIssue({ cardId, toColumnId, index }: KanbanMove) {
    const status = statuses.find((item) => item.value === toColumnId);
    if (!status) return;
    const nextVisible = visible.filter(
      (item) => item.id !== cardId && item.status === status.value,
    )[index];
    setIssues((stored: unknown) => {
      const previous = restoreIssues(stored);
      const moved = previous.find((item) => item.id === cardId);
      if (!moved) return previous;
      const next = previous.filter((item) => item.id !== cardId);
      const target = nextVisible
        ? next.findIndex((item) => item.id === nextVisible.id)
        : -1;
      next.splice(target < 0 ? next.length : target, 0, {
        ...moved,
        status: status.value,
      });
      return next;
    });
  }

  function saveView(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    setSaved((previous: unknown) => [
      ...restoreViews(previous).filter((item) => item.name !== nextName),
      { name: nextName, filters: parsed ? query : "", layout },
    ]);
    setName("");
  }

  return (
    <div className="min-w-0 space-y-5">
      <FilterBuilder
        fields={fields}
        value={filter}
        onValueChange={(next) =>
          setQuery(next.children.length ? JSON.stringify(next) : null)
        }
      />
      {query && (
        <Button
          type="button"
          size="sm"
          appearance="outline"
          onClick={() => setQuery(null)}
        >
          Clear filters
        </Button>
      )}
      {!parsed && (
        <p role="status" className="text-sm">
          These URL filters are unsupported. Showing all issues.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <form
          onSubmit={saveView}
          className="flex min-w-0 flex-wrap items-end gap-2"
        >
          <label className="grid gap-1 text-sm">
            View name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={48}
              required
              className="h-9 max-w-full rounded-md border border-current/30 bg-transparent px-2"
            />
          </label>
          <Button type="submit" size="sm" appearance="outline">
            Save view
          </Button>
        </form>
        <div
          role="group"
          aria-label="Issue layout"
          className="flex flex-wrap gap-2"
        >
          <Button
            type="button"
            size="sm"
            appearance={layout === "table" ? "default" : "outline"}
            aria-pressed={layout === "table"}
            onClick={() => setView(null)}
          >
            Table
          </Button>
          <Button
            type="button"
            size="sm"
            appearance={layout === "board" ? "default" : "outline"}
            aria-pressed={layout === "board"}
            onClick={() => setView("board")}
          >
            Board
          </Button>
        </div>
      </div>
      {saved.length > 0 && (
        <label className="grid max-w-xs gap-1 text-sm">
          Saved views
          <span className="relative block min-w-0">
            <select
              value=""
              className="h-9 w-full appearance-none rounded-md border border-current/30 bg-transparent ps-2 pe-8 focus-visible:outline-2 focus-visible:outline-offset-2 forced-colors:appearance-auto forced-colors:pe-2"
              onChange={(event) => {
                const selected = saved.find(
                  (item) => item.name === event.target.value,
                );
                if (!selected) return;
                setQuery(selected.filters || null);
                setView(selected.layout === "board" ? "board" : null);
              }}
            >
              <option value="">Apply a saved view</option>
              {saved.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 forced-colors:hidden"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </span>
        </label>
      )}
      <p role="status" className="text-sm opacity-75">
        {visible.length} of {issues.length} issues
      </p>
      {layout === "table" ? (
        <DataTable
          data={visible}
          columns={columns}
          getRowId={(row) => row.id}
          caption="Issues"
          emptyContent="No issues match your filters."
        />
      ) : (
        <KanbanBoard
          columns={statuses.map((status) => ({
            id: status.value,
            title: status.label,
            cards: visible.filter((item) => item.status === status.value),
          }))}
          onMove={moveIssue}
          renderCard={(card) => (
            <div className="space-y-2">
              <p className="break-words font-medium">{card.title}</p>
              <Button
                type="button"
                size="sm"
                appearance="ghost"
                onClick={() => setActive(card.id)}
              >
                Open {card.id}
              </Button>
            </div>
          )}
        />
      )}

      {issue && (
        <IssueDetail
          key={issue.id}
          issue={issue}
          close={() => setActive(null)}
          save={(next) => {
            setIssues((previous: unknown) =>
              restoreIssues(previous).map((item) =>
                item.id === issue.id ? { ...item, description: next } : item,
              ),
            );
            setActive(null);
          }}
        />
      )}
    </div>
  );
}

function IssueDetail({
  issue,
  close,
  save,
}: {
  issue: Issue;
  close: () => void;
  save: (value: RichTextValue) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(issue.description);
  return (
    <Drawer
      open
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DrawerContent
        size="lg"
        className="flex max-h-dvh flex-col overflow-hidden p-0"
      >
        <DrawerHeader className="m-0 shrink-0 border-b border-current/15 px-5 py-4 pe-16">
          <DrawerTitle className="break-words">{issue.title}</DrawerTitle>
          <p className="text-sm opacity-75">
            {issue.id} · {issue.owner}
          </p>
          <DrawerClose />
        </DrawerHeader>
        <DrawerBody className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-inherit">
          {editing ? (
            <RichTextField
              label="Description"
              value={draft}
              onValueChange={setDraft}
            />
          ) : (
            <RichTextContent value={issue.description} />
          )}
        </DrawerBody>
        <DrawerFooter className="m-0 shrink-0 border-t border-current/15 px-5 py-4">
          {editing ? (
            <Button type="button" onClick={() => save(draft)}>
              Save description
            </Button>
          ) : (
            <Button type="button" onClick={() => setEditing(true)}>
              Edit description
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
