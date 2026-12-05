"use client";

import { useMemo } from "react";
import { BarChart } from "@zentauri-ui/zentauri-components/charts/bar";
import { FiRefreshCw } from "react-icons/fi";
import { Badge } from "@zentauri-ui/zentauri-components/ui/badge";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import { DataTable } from "@zentauri-ui/zentauri-components/ui/data-table";
import type { DataTableColumn } from "@zentauri-ui/zentauri-components/ui/data-table";
import {
  Skeleton,
  SkeletonText,
} from "@zentauri-ui/zentauri-components/ui/skeleton";
import { useToast } from "@zentauri-ui/zentauri-components/ui/toast";

import { useDashboard } from "@/components/dashboard/sub-components/dashboard-context";
import { useDashboardTheme } from "@/components/dashboard/theme/theme-context";
import { type Order } from "@/components/dashboard/lib/mock-data";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const statusAppearance: Record<
  Order["status"],
  "green" | "yellow" | "destructive"
> = {
  Paid: "green",
  Pending: "yellow",
  Refunded: "destructive",
};

const columns: DataTableColumn<Order>[] = [
  {
    id: "id",
    header: "Order",
    accessor: "id",
    sortable: true,
    filterable: true,
    cell: ({ value }) => (
      <span className="font-mono text-xs opacity-80">{String(value)}</span>
    ),
  },
  {
    id: "customer",
    header: "Customer",
    accessor: "customer",
    sortable: true,
    filterable: true,
    cell: ({ value }) => <span className="font-medium">{String(value)}</span>,
  },
  {
    id: "plan",
    header: "Plan",
    accessor: "plan",
    filterable: true,
  },
  {
    id: "status",
    header: "Status",
    accessor: "status",
    filterable: true,
    cell: ({ value }) => {
      const status = value as Order["status"];
      return (
        <Badge
          appearance={statusAppearance[status]}
          size="sm"
          className="text-xs"
        >
          {status}
        </Badge>
      );
    },
  },
  {
    id: "amount",
    header: "Amount",
    accessor: "amount",
    sortable: true,
    textAlign: "right",
    cell: ({ value }) => (
      <span className="tabular-nums font-medium">
        {currency.format(Number(value))}
      </span>
    ),
  },
  {
    id: "date",
    header: "Date",
    accessor: "date",
    sortable: true,
  },
];

function downloadCsv(filename: string, rows: Order[]) {
  const header = ["id", "customer", "plan", "status", "amount", "date"];
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [row.id, row.customer, row.plan, row.status, row.amount, row.date]
        .map(escape)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

function TableSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="flex gap-3">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-9 w-24" />
      </div>
      <Skeleton className="h-10 w-full" />
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonText key={i} lines={1} className="h-10" />
      ))}
    </div>
  );
}

export function DataSection() {
  const { filteredOrders, isRefreshing, refresh } = useDashboard();
  const { accentChart, mode } = useDashboardTheme();
  const { toast } = useToast();

  const ordersByDay = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { date } of filteredOrders)
      counts.set(date, (counts.get(date) ?? 0) + 1);
    return Array.from(counts)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, count]) => ({ day: date.slice(5), count }));
  }, [filteredOrders]);

  return (
    <Card appearance="glass" className="p-5">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle as="h2" className="text-base font-semibold">
            Recent Orders
          </CardTitle>
          <CardDescription className="text-xs opacity-70">
            Sortable, filterable, paginated — with bulk actions and CSV export.
          </CardDescription>
        </div>
        <Button
          appearance="secondary"
          size="sm"
          type="button"
          disabled={isRefreshing}
          className="inline-flex shrink-0 items-center gap-2"
          onClick={refresh}
        >
          <FiRefreshCw
            aria-hidden
            className={isRefreshing ? "motion-safe:animate-spin" : undefined}
          />
          {isRefreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </CardHeader>
      <CardBody className="mt-3 space-y-4">
        <section
          aria-label="Filtered orders by date"
          className="min-w-0 space-y-2"
        >
          <h3 className="text-sm font-semibold">Orders by date</h3>
          <p role="status" className="text-sm opacity-80">
            {filteredOrders.length} matching orders
          </p>
          {ordersByDay.length > 0 && (
            <BarChart
              data={ordersByDay}
              xKey="day"
              series={[
                { dataKey: "count", name: "Orders", color: accentChart },
              ]}
              appearance={mode === "dark" ? "glass" : "default"}
              density="compact"
              height={210}
              showGrid
              showTooltip
            />
          )}
        </section>
        <DataTable
          aria-label="Recent orders"
          appearance="default"
          size="md"
          stickyHeader={false}
          textAlign="left"
          columns={columns}
          data={filteredOrders}
          getRowId={(row) => row.id}
          enableRowSelection
          enableColumnVisibility
          pagination={{ pageSize: 6 }}
          search={{ placeholder: "Search orders…" }}
          defaultSortKey="date"
          defaultSortDirection="descending"
          loading={isRefreshing}
          loadingContent={<TableSkeleton />}
          emptyContent="No orders match the current filters."
          bulkActions={[
            {
              label: "Export CSV",
              onSelect: (selected) => {
                downloadCsv("orders-selected.csv", selected);
                toast({
                  title: "Export started",
                  description: `${selected.length} order${selected.length === 1 ? "" : "s"} saved as CSV.`,
                  appearance: "success",
                });
              },
            },
            {
              label: "Mark reviewed",
              onSelect: (selected) => {
                toast({
                  title: "Marked reviewed",
                  description: `${selected.length} order${selected.length === 1 ? "" : "s"} flagged for follow-up.`,
                  appearance: "default",
                });
              },
            },
          ]}
        />
      </CardBody>
    </Card>
  );
}
