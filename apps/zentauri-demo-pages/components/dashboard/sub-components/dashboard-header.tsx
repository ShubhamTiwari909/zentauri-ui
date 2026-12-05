"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@zentauri-ui/zentauri-components/ui/select";

import {
  orderStatuses,
  useDashboard,
} from "@/components/dashboard/sub-components/dashboard-context";
import { ThemeSwitcher } from "@/components/dashboard/theme/theme-switcher";
import {
  DATE_RANGES,
  DEFAULT_DATE_RANGE,
} from "@/components/dashboard/lib/date-range";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import Link from "next/link";
import { CodeDrawer } from "@/components/dashboard/code/code-drawer";

export function DashboardHeader() {
  const { dateRange, orderStatus, setFilters } = useDashboard();

  const dateLabel = DATE_RANGES.find(({ value }) => value === dateRange)?.label;
  const statusLabel = orderStatus === "all" ? "All statuses" : orderStatus;

  return (
    <header className="flex flex-col gap-4">
      <div>
        <Link
          href="/demo"
          className="mb-2 inline-block text-sm underline underline-offset-4"
        >
          All demos
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          Analytics Dashboard
        </h1>
        <p className="text-sm opacity-80">
          Explore sample orders. Date and status filters are saved in the URL.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-40">
          <Select
            multiple={false}
            value={[dateRange]}
            onChange={(next) => {
              const match = DATE_RANGES.find(({ value }) => value === next[0]);
              if (match) setFilters({ range: match.value });
            }}
          >
            <SelectTrigger
              aria-label={`Order date range: ${dateLabel}`}
              className="min-h-11 w-full"
            >
              {dateLabel}
            </SelectTrigger>
            <SelectContent className="w-full">
              {DATE_RANGES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-40">
          <Select
            multiple={false}
            value={[orderStatus]}
            onChange={(next) => {
              const status = orderStatuses.find((value) => value === next[0]);
              if (status || next[0] === "all")
                setFilters({ status: status ?? "all" });
            }}
          >
            <SelectTrigger
              aria-label={`Order status: ${statusLabel}`}
              className="min-h-11 w-full"
            >
              {statusLabel}
            </SelectTrigger>
            <SelectContent className="w-full">
              <SelectItem value="all">All statuses</SelectItem>
              {orderStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {(dateRange !== DEFAULT_DATE_RANGE || orderStatus !== "all") && (
          <Button
            appearance="ghost"
            size="sm"
            onClick={() =>
              setFilters({ range: DEFAULT_DATE_RANGE, status: "all" })
            }
          >
            Reset filters
          </Button>
        )}
        <ThemeSwitcher />
        <CodeDrawer />
      </div>
    </header>
  );
}
