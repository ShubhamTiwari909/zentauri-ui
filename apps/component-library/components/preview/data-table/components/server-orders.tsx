"use client";

import { useEffect, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  DataTable,
  type DataTableColumn,
  type DataTableQuery,
} from "@zentauri-ui/zentauri-components/ui/data-table";

type Order = { id: string; customer: string; total: number };
type Page = { rows: Order[]; totalRows: number };
const columns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", accessor: "id" },
  { id: "customer", header: "Customer", accessor: "customer", sortable: true },
  {
    id: "total",
    header: "Total (USD)",
    accessor: "total",
    sortable: true,
    textAlign: "right",
  },
];

export function ServerOrders() {
  const [query, setQuery] = useState<DataTableQuery>({
    page: 1,
    pageSize: 5,
    search: "",
    sortDirection: "none",
  });
  const [page, setPage] = useState<Page>({ rows: [], totalRows: 0 });
  const [status, setStatus] = useState<"loading" | "failed" | "ready">(
    "loading",
  );
  const [fail, setFail] = useState(false);

  function request(next: DataTableQuery, simulateFailure = false) {
    setStatus("loading");
    setFail(simulateFailure);
    setQuery({ ...next });
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(query.page),
      pageSize: String(query.pageSize),
      search: query.search,
      sortKey: query.sortKey ?? "",
      sortDirection: query.sortDirection,
    });
    if (fail) params.set("fail", "1");
    async function load() {
      try {
        const response = await fetch("/api/demo-orders?" + params, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Request failed");
        const next: Page = await response.json();
        if (controller.signal.aborted) return;
        setPage(next);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("failed");
      }
    }
    void load();
    return () => controller.abort();
  }, [query, fail]);

  return (
    <div className="min-w-0 space-y-4">
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Orders per page"
      >
        {[5, 10].map((pageSize) => (
          <Button
            key={pageSize}
            size="sm"
            appearance={pageSize === query.pageSize ? "default" : "outline"}
            aria-pressed={pageSize === query.pageSize}
            onClick={() => request({ ...query, pageSize, page: 1 })}
          >
            {pageSize} per page
          </Button>
        ))}
        <Button
          size="sm"
          appearance="outline"
          onClick={() => request(query, true)}
        >
          Simulate error
        </Button>
      </div>
      <DataTable
        aria-label="Server orders"
        columns={columns}
        getRowId={(row) => row.id}
        data={status === "ready" ? page.rows : []}
        enableRowSelection
        search={{
          label: "Search server orders",
          placeholder: "Search orders or customers",
        }}
        serverSide={{
          query,
          totalRows: page.totalRows,
          onQueryChange: request,
        }}
        loading={status === "loading"}
        loadingContent={<span role="status">Loading orders…</span>}
        emptyContent={
          status === "failed" ? (
            <div role="alert">
              Could not load orders.{" "}
              <Button size="sm" onClick={() => request(query)}>
                Retry
              </Button>
            </div>
          ) : (
            "No matching orders."
          )
        }
      />
    </div>
  );
}
