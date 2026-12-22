"use client";

import { useState } from "react";
import { BarChart } from "@zentauri-ui/zentauri-components/charts/bar";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  DatePicker,
  type DateRange,
} from "@zentauri-ui/zentauri-components/ui/date-picker";
import {
  DataTable,
  type DataTableColumn,
} from "@zentauri-ui/zentauri-components/ui/data-table";

const november = (day: number) => new Date(2026, 10, day);
const sample = [
  { id: "A101", customer: "Atlas Studio", day: 1, total: 320 },
  { id: "A102", customer: "Cedar Labs", day: 2, total: 680 },
  { id: "A103", customer: "Drift Works", day: 2, total: 240 },
  { id: "A104", customer: "Fieldwork", day: 4, total: 520 },
  { id: "A105", customer: "Olive Press", day: 5, total: 760 },
  { id: "A106", customer: "Lumen", day: 6, total: 480 },
  { id: "A107", customer: "Paper Kite", day: 8, total: 620 },
  { id: "A108", customer: "Studio North", day: 9, total: 880 },
  { id: "A109", customer: "Terra", day: 10, total: 360 },
];
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const columns: DataTableColumn<(typeof sample)[number]>[] = [
  { id: "id", header: "Order", accessor: "id" },
  { id: "customer", header: "Customer", accessor: "customer" },
  {
    id: "day",
    header: "Date",
    accessor: "day",
    sortable: true,
    cell: ({ row }) => `Nov ${row.day}`,
  },
  {
    id: "total",
    header: "Total",
    accessor: "total",
    sortable: true,
    textAlign: "right",
    cell: ({ row }) => money.format(row.total),
  },
];

export default function AnalyticsDashboard() {
  const [range, setRange] = useState<DateRange>({ from: undefined });
  // The first click previews a single day until the end of the range is chosen.
  const first = range.from?.getDate() ?? 1;
  const last = range.to?.getDate() ?? range.from?.getDate() ?? 30;
  const orders = sample.filter(
    (order) => order.day >= first && order.day <= last,
  );
  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const daily = Array.from({ length: last - first + 1 }, (_, index) => {
    const day = first + index;
    return {
      date: `Nov ${day}`,
      sales: orders.reduce(
        (sum, order) => (order.day === day ? sum + order.total : sum),
        0,
      ),
    };
  });
  return (
    <section
      aria-label="Order analytics"
      className="@container min-w-0 space-y-5 text-slate-950 dark:text-slate-50"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">November 2026</h2>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <DatePicker
            mode="range"
            value={range}
            onValueChange={(next) => setRange(next ?? { from: undefined })}
            minDate={november(1)}
            maxDate={november(30)}
            today={november(1)}
            locale="en-US"
            formatOptions={{ month: "short", day: "numeric" }}
            placeholder="Choose dates"
            aria-label="Filter order dates"
            size="sm"
          />
          <Button
            size="sm"
            appearance="outline"
            onClick={() => setRange({ from: november(1), to: november(7) })}
          >
            First week
          </Button>
          <Button
            size="sm"
            appearance="outline"
            disabled={!range.from}
            onClick={() => setRange({ from: undefined })}
          >
            Reset range
          </Button>
        </div>
      </div>
      <dl aria-live="polite" className="grid gap-3 @md:grid-cols-3">
        {Object.entries({
          Revenue: money.format(revenue),
          Orders: orders.length,
          "Average order": orders.length
            ? money.format(revenue / orders.length)
            : "—",
        }).map(([label, value]) => (
          <div
            key={label}
            className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 dark:border-white/15 dark:bg-white/5"
          >
            <dt className="text-sm text-slate-600 dark:text-slate-300">
              {label}
            </dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {orders.length > 0 && (
        <figure className="min-w-0 space-y-2">
          <figcaption className="text-sm font-semibold">
            Daily revenue in USD · Nov {first}
            {last !== first && `–${last}`}
          </figcaption>
          <BarChart
            data={daily}
            xKey="date"
            series={[
              { dataKey: "sales", name: "Revenue (USD)", color: "#6366f1" },
            ]}
            density="compact"
            height={220}
          />
        </figure>
      )}
      <DataTable
        aria-label="Matching orders"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        showRowCount={false}
        tableClassName="min-w-[28rem]"
        tableScrollAreaAriaLabel="Order details"
        emptyContent={
          <span role="status">
            No orders in this range. Reset the range to see all orders.
          </span>
        }
      />
    </section>
  );
}
