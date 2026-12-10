"use client";

import { useEffect, useRef, useSyncExternalStore, useState } from "react";
import {
  LuArrowDownUp,
  LuBookmark,
  LuBookmarkPlus,
  LuSlidersHorizontal,
  LuX,
} from "react-icons/lu";
import { useLocalStorage } from "@zentauri-ui/zentauri-components/hooks/useLocalStorage";
import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";
import {
  DataTable,
  type DataTableColumn,
} from "@zentauri-ui/zentauri-components/ui/data-table";

const orders = [
  { id: "1540", customer: "Cedar Studio", status: "Paid" },
  { id: "1539", customer: "Fieldwork", status: "Open" },
  { id: "1538", customer: "Studio North", status: "Paid" },
  { id: "1537", customer: "Lumen", status: "Open" },
] as const;

type Order = (typeof orders)[number];
type View = { name: string; state: string };

const columns: DataTableColumn<Order>[] = [
  {
    id: "id",
    header: "Order",
    accessor: "id",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
        #{row.id}
      </span>
    ),
  },
  { id: "customer", header: "Customer", accessor: "customer" },
  {
    id: "status",
    header: "Status",
    accessor: "status",
    cell: ({ row }) => (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${row.status === "Paid" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200" : "bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200"}`}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {row.status}
      </span>
    ),
  },
];

const control =
  "min-h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100";
const primary =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:opacity-50 dark:bg-indigo-400 dark:text-slate-950 dark:hover:bg-indigo-300";

export default function SavedViews({
  preserveHistoryState = false,
}: { preserveHistoryState?: boolean } = {}) {
  const [state, setState] = useQueryState("orders", {
    history: "push",
    preserveHistoryState,
  });
  const [stored, setViews] = useLocalStorage<View[]>(
    "zentauri:saved-order-views",
    [],
  );
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const views =
    hydrated && Array.isArray(stored)
      ? stored.filter(
          (view) =>
            typeof view?.name === "string" && typeof view.state === "string",
        )
      : [];
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const saveToggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const params = new URLSearchParams(state);
  const requestedStatus = params.get("status");
  const status =
    requestedStatus === "Open" || requestedStatus === "Paid"
      ? requestedStatus
      : "";
  const sort = params.get("sort") === "asc" ? "asc" : "desc";

  useEffect(() => {
    if (saving) input.current?.focus();
  }, [saving]);

  function update(key: string, value: string) {
    if (value) params.set(key, value);
    else params.delete(key);
    setState(params.toString() || null);
  }

  function closeSaveForm() {
    setSaving(false);
    setName("");
    saveToggle.current?.focus();
  }

  const filtered = orders
    .filter((order) => !status || order.status === status)
    .sort((left, right) =>
      sort === "asc"
        ? Number(left.id) - Number(right.id)
        : Number(right.id) - Number(left.id),
    );

  return (
    <section
      aria-label="Order views"
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-slate-950 dark:text-slate-100"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-2.5">
          <h3 className="text-lg font-semibold tracking-tight">Orders</h3>
          <span
            role="status"
            className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-700 dark:bg-white/10 dark:text-slate-200"
          >
            {filtered.length} of {orders.length}
          </span>
        </div>
        <button
          ref={saveToggle}
          type="button"
          className={primary}
          aria-expanded={saving}
          onClick={() => (saving ? closeSaveForm() : setSaving(true))}
        >
          <LuBookmarkPlus aria-hidden="true" className="size-4" /> Save view
        </button>
      </header>
      <div className="space-y-3 border-y border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.035] sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <LuSlidersHorizontal aria-hidden="true" className="size-4" />
            <span>Status</span>
            <select
              aria-label="Status"
              className={control}
              value={status}
              onChange={(event) => update("status", event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="Paid">Paid</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <LuArrowDownUp aria-hidden="true" className="size-4" />
            <span>Sort</span>
            <select
              aria-label="Sort"
              className={control}
              value={sort}
              onChange={(event) => update("sort", event.target.value)}
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
          </label>
        </div>
        {!!views.length && (
          <ul aria-label="Saved views" className="flex flex-wrap gap-2">
            {views.map((view) => (
              <li
                key={view.name}
                className="flex max-w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-xs dark:border-white/15 dark:bg-slate-900"
              >
                <button
                  type="button"
                  className="flex min-h-9 min-w-0 items-center gap-1.5 px-2.5 text-start font-medium hover:bg-slate-100 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800 dark:hover:bg-white/10 dark:aria-pressed:bg-indigo-500/15 dark:aria-pressed:text-indigo-200"
                  aria-pressed={view.state === state}
                  onClick={() => setState(view.state || null)}
                >
                  <LuBookmark
                    aria-hidden="true"
                    className="size-3.5 shrink-0"
                  />
                  <span className="truncate">{view.name}</span>
                </button>
                <button
                  type="button"
                  className="grid min-h-9 w-8 shrink-0 place-items-center border-s border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10"
                  aria-label={`Delete ${view.name}`}
                  onClick={() =>
                    setViews(views.filter((item) => item.name !== view.name))
                  }
                >
                  <LuX aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {saving && (
          <form
            className="flex flex-wrap items-end gap-2 rounded-xl border border-indigo-200 bg-indigo-50/75 p-3 dark:border-indigo-400/30 dark:bg-indigo-400/10"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = name.trim();
              if (!trimmed) return;
              setViews([
                ...views.filter((view) => view.name !== trimmed),
                { name: trimmed, state },
              ]);
              closeSaveForm();
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeSaveForm();
            }}
          >
            <label className="grid min-w-0 flex-auto gap-1 text-xs font-medium sm:flex-none">
              View name
              <input
                ref={input}
                className={control}
                placeholder="e.g. Open orders"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
              />
            </label>
            <button type="submit" className={primary} disabled={!name.trim()}>
              Save
            </button>
            <button
              type="button"
              className={`${control} font-medium hover:bg-slate-50 dark:hover:bg-slate-800`}
              onClick={closeSaveForm}
            >
              Cancel
            </button>
          </form>
        )}
      </div>
      <DataTable
        aria-label="Orders"
        data={filtered}
        getRowId={(order) => order.id}
        columns={columns}
        className="p-0"
        tableClassName="rounded-none border-0"
      />
    </section>
  );
}
