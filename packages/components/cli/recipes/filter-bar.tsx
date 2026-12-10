"use client";

import { useMemo, useRef } from "react";
import { useQueryState } from "@zentauri-ui/zentauri-components/hooks/useQueryState";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
} from "@zentauri-ui/zentauri-components/ui/combobox";
import {
  DataTable,
  type DataTableColumn,
} from "@zentauri-ui/zentauri-components/ui/data-table";
import {
  DatePicker,
  formatDatePickerValue,
  type DateRange,
} from "@zentauri-ui/zentauri-components/ui/date-picker";

const statuses = ["Pending", "Processing", "Shipped", "Delivered"] as const;

type Order = {
  id: string;
  customer: string;
  placedOn: string;
  status: (typeof statuses)[number];
  total: number;
};

const orders: Order[] = [
  {
    id: "ORD-1051",
    customer: "Northwind",
    placedOn: "2026-11-21",
    status: "Pending",
    total: 84,
  },
  {
    id: "ORD-1050",
    customer: "Studio Finch",
    placedOn: "2026-11-19",
    status: "Processing",
    total: 136,
  },
  {
    id: "ORD-1049",
    customer: "Alder Supply",
    placedOn: "2026-11-17",
    status: "Shipped",
    total: 245,
  },
  {
    id: "ORD-1048",
    customer: "Cedar & Co.",
    placedOn: "2026-11-13",
    status: "Processing",
    total: 72,
  },
  {
    id: "ORD-1047",
    customer: "Fieldwork",
    placedOn: "2026-11-10",
    status: "Shipped",
    total: 128,
  },
  {
    id: "ORD-1046",
    customer: "Sora Market",
    placedOn: "2026-11-08",
    status: "Delivered",
    total: 319,
  },
  {
    id: "ORD-1045",
    customer: "Arc Goods",
    placedOn: "2026-11-04",
    status: "Delivered",
    total: 156,
  },
  {
    id: "ORD-1044",
    customer: "Paper House",
    placedOn: "2026-11-02",
    status: "Shipped",
    total: 94,
  },
];

const sampleMonth = new Date(2026, 10, 1);
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const currencyFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const columns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", accessor: "id", sortable: true },
  { id: "customer", header: "Customer", accessor: "customer" },
  {
    id: "placedOn",
    header: "Placed",
    accessor: "placedOn",
    sortable: true,
    cell: ({ row }) => dateFormat.format(new Date(`${row.placedOn}T00:00:00Z`)),
  },
  { id: "status", header: "Status", accessor: "status" },
  {
    id: "total",
    header: "Total",
    accessor: "total",
    sortable: true,
    textAlign: "right",
    cell: ({ row }) => currencyFormat.format(row.total),
  },
];

type OrderFilters = { date: DateRange; statuses: string[] };

const emptyFilters: OrderFilters = { date: { from: undefined }, statuses: [] };

// The picker returns local dates. Compare calendar days without a UTC offset.
function localDateKey(date: Date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.valueOf()) && localDateKey(date) === value
    ? date
    : undefined;
}

function readFilters(value: string): OrderFilters {
  const params = new URLSearchParams(value);
  const from = parseLocalDate(params.get("from"));
  const to = parseLocalDate(params.get("to"));
  return {
    date: { from, to: from && to && to >= from ? to : undefined },
    statuses: statuses.filter((status) =>
      params.getAll("status").includes(status),
    ),
  };
}

function serializeFilters(filters: OrderFilters) {
  const params = new URLSearchParams();
  if (filters.date.from) {
    params.set("from", localDateKey(filters.date.from));
    if (filters.date.to) params.set("to", localDateKey(filters.date.to));
  }
  for (const status of filters.statuses) params.append("status", status);
  return params.toString() || null;
}

function FilterChip({
  label,
  removeLabel,
  onRemove,
}: {
  label: string;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      appearance="outline"
      aria-label={removeLabel}
      onClick={onRemove}
      className="min-h-8 gap-2 rounded-full"
    >
      {label}
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      >
        <path d="m4 4 8 8M12 4l-8 8" />
      </svg>
    </Button>
  );
}

export default function FilterableOrders() {
  const [encodedFilters, setEncodedFilters] = useQueryState("orderFilters", {
    history: "push",
    preserveHistoryState: false,
  });
  const filters = useMemo(() => readFilters(encodedFilters), [encodedFilters]);
  const setFilters = (next: OrderFilters) =>
    setEncodedFilters(serializeFilters(next));
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const statusTrigger = useRef<HTMLButtonElement>(null);
  const { date, statuses: selectedStatuses } = filters;

  const firstDay = date.from ? localDateKey(date.from) : undefined;
  const lastDay = date.to ? localDateKey(date.to) : firstDay;
  const matchingOrders = orders.filter(
    (order) =>
      (!firstDay || order.placedOn >= firstDay) &&
      (!lastDay || order.placedOn <= lastDay) &&
      (selectedStatuses.length === 0 ||
        selectedStatuses.includes(order.status)),
  );
  const hasFilters = Boolean(firstDay || selectedStatuses.length > 0);

  return (
    <section aria-label="Filterable orders" className="min-w-0">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full min-w-0 space-y-1.5 sm:w-auto">
          <p className="text-sm font-medium">Order date</p>
          <DatePicker
            ref={dateTrigger}
            mode="range"
            value={date}
            onValueChange={(next) =>
              setFilters({ ...filters, date: next ?? emptyFilters.date })
            }
            today={sampleMonth}
            locale="en-US"
            placeholder="Any date"
            aria-label="Filter by order date"
            className="w-full sm:w-auto"
            size="sm"
          />
        </div>
        <div className="w-full min-w-0 space-y-1.5 sm:w-56">
          <p className="text-sm font-medium">Status</p>
          <Combobox
            multiple
            value={selectedStatuses}
            onChange={(next) => setFilters({ ...filters, statuses: next })}
          >
            <ComboboxTrigger
              size="sm"
              variant="outline"
              aria-label="Filter by status"
              ref={statusTrigger}
              className="w-full justify-between"
            >
              {selectedStatuses.length
                ? `${selectedStatuses.length} selected`
                : "Any status"}
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </ComboboxTrigger>
            <ComboboxContent>
              <ComboboxSearch
                aria-label="Search statuses"
                placeholder="Search statuses"
              />
              <ComboboxList>
                {statuses.map((status) => (
                  <ComboboxItem key={status} value={status}>
                    {status}
                  </ComboboxItem>
                ))}
              </ComboboxList>
              <ComboboxEmpty />
            </ComboboxContent>
          </Combobox>
        </div>
        <Button
          type="button"
          size="sm"
          appearance="ghost"
          aria-disabled={!hasFilters}
          className="aria-disabled:opacity-50"
          onClick={() => {
            if (hasFilters) setFilters(emptyFilters);
          }}
        >
          Clear all
        </Button>
      </div>
      {hasFilters && (
        <ul
          aria-label="Active filters"
          role="list"
          className="mt-3 flex flex-wrap gap-2"
        >
          {firstDay && (
            <li>
              <FilterChip
                label={formatDatePickerValue(date, "en-US")}
                removeLabel="Remove order date filter"
                onRemove={() => {
                  setFilters({ ...filters, date: emptyFilters.date });
                  dateTrigger.current?.focus();
                }}
              />
            </li>
          )}
          {selectedStatuses.map((status) => (
            <li key={status}>
              <FilterChip
                label={status}
                removeLabel={`Remove status ${status}`}
                onRemove={() => {
                  setFilters({
                    ...filters,
                    statuses: selectedStatuses.filter(
                      (value) => value !== status,
                    ),
                  });
                  statusTrigger.current?.focus();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mb-2 mt-4 text-sm tabular-nums">
        {matchingOrders.length} of {orders.length} orders
      </p>
      <DataTable
        aria-label="Orders"
        appearance="default"
        size="md"
        stickyHeader={false}
        textAlign="left"
        data={matchingOrders}
        columns={columns}
        getRowId={(order) => order.id}
        tableClassName="min-w-[32rem]"
        tableScrollAreaAriaLabel="Orders table"
        emptyContent="No orders match these filters."
        showRowCount={false}
      />
    </section>
  );
}
