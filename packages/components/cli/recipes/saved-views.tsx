"use client";

import { useSyncExternalStore, useState } from "react";
import { useLocalStorage } from "@zentauri-ui/zentauri-components/hooks/useLocalStorage";
import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";
import { DataTable } from "@zentauri-ui/zentauri-components/ui/data-table";

const orders = [
  { id: "1540", customer: "Cedar Studio", status: "Paid" },
  { id: "1539", customer: "Fieldwork", status: "Open" },
  { id: "1538", customer: "Studio North", status: "Paid" },
  { id: "1537", customer: "Lumen", status: "Open" },
];

type View = { name: string; state: string };

export default function SavedViews() {
  const [state, setState] = useQueryState("orders", {
    history: "push",
    preserveHistoryState: false,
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
  const params = new URLSearchParams(state);
  const requestedStatus = params.get("status");
  const status =
    requestedStatus === "Open" || requestedStatus === "Paid"
      ? requestedStatus
      : "";
  const sort = params.get("sort") === "asc" ? "asc" : "desc";

  function update(key: string, value: string) {
    if (value) params.set(key, value);
    else params.delete(key);
    setState(params.toString() || null);
  }

  const filtered = orders.filter((order) => !status || order.status === status);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="grid gap-1">
          Status
          <select
            className="rounded border border-current/20 bg-transparent p-1"
            value={status}
            onChange={(event) => update("status", event.target.value)}
          >
            <option value="">All orders</option>
            <option>Open</option>
            <option>Paid</option>
          </select>
        </label>
        <label className="grid gap-1">
          Sort
          <select
            className="rounded border border-current/20 bg-transparent p-1"
            value={sort}
            onChange={(event) => update("sort", event.target.value)}
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            setViews([
              ...views.filter((view) => view.name !== trimmed),
              { name: trimmed, state },
            ]);
            setName("");
          }}
        >
          <label className="grid gap-1">
            View name
            <input
              className="rounded border border-current/20 bg-transparent p-1"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
            />
          </label>
          <button
            className="rounded border border-current/20 px-2 py-1"
            type="submit"
            disabled={!name.trim()}
          >
            Save view
          </button>
        </form>
      </div>
      {!!views.length && (
        <ul aria-label="Saved views" className="flex flex-wrap gap-2 text-sm">
          {views.map((view) => (
            <li
              key={view.name}
              className="flex overflow-hidden rounded border border-current/20"
            >
              <button
                type="button"
                className="px-2 py-1"
                onClick={() => setState(view.state || null)}
              >
                {view.name}
              </button>
              <button
                type="button"
                className="border-s border-current/20 px-2"
                aria-label={`Delete ${view.name}`}
                onClick={() =>
                  setViews(views.filter((item) => item.name !== view.name))
                }
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <DataTable
        aria-label="Orders"
        data={filtered.sort((left, right) =>
          sort === "asc"
            ? left.id.localeCompare(right.id)
            : right.id.localeCompare(left.id),
        )}
        getRowId={(order) => order.id}
        columns={[
          { id: "id", header: "Order", accessor: "id" },
          { id: "customer", header: "Customer", accessor: "customer" },
          { id: "status", header: "Status", accessor: "status" },
        ]}
      />
    </div>
  );
}
