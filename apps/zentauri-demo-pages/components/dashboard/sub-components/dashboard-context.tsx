"use client";

import { useSearchParams } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  DATE_RANGES,
  DEFAULT_DATE_RANGE,
  filterByIsoDate,
  type DateRange,
} from "@/components/dashboard/lib/date-range";
import { orders, type Order } from "@/components/dashboard/lib/mock-data";

export const orderStatuses = ["Paid", "Pending", "Refunded"] as const;
type OrderStatus = "all" | Order["status"];
type Filters = { range: DateRange; status: OrderStatus };

type DashboardContextValue = {
  dateRange: DateRange;
  orderStatus: OrderStatus;
  filteredOrders: Order[];
  setFilters: (filters: Partial<Filters>) => void;
  isRefreshing: boolean;
  refresh: () => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function useDashboard(): DashboardContextValue {
  const context = useContext(DashboardContext);
  if (!context)
    throw new Error("useDashboard must be used inside DashboardProvider");
  return context;
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const params = useSearchParams();
  const dateRange =
    DATE_RANGES.find(({ value }) => value === params.get("range"))?.value ??
    DEFAULT_DATE_RANGE;
  const orderStatus =
    orderStatuses.find((status) => status === params.get("status")) ?? "all";
  const [isRefreshing, setIsRefreshing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setFilters = useCallback(({ range, status }: Partial<Filters>) => {
    const url = new URL(window.location.href);
    if (range) {
      if (range === DEFAULT_DATE_RANGE) url.searchParams.delete("range");
      else url.searchParams.set("range", range);
    }
    if (status) {
      if (status === "all") url.searchParams.delete("status");
      else url.searchParams.set("status", status);
    }
    if (url.href !== window.location.href) {
      window.history.pushState(null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  const filteredOrders = useMemo(
    () =>
      filterByIsoDate(orders, dateRange).filter(
        (order) => orderStatus === "all" || order.status === orderStatus,
      ),
    [dateRange, orderStatus],
  );

  const refresh = useCallback(() => {
    if (timer.current !== null) return;
    setIsRefreshing(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setIsRefreshing(false);
    }, 900);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <DashboardContext.Provider
      value={{
        dateRange,
        orderStatus,
        filteredOrders,
        setFilters,
        isRefreshing,
        refresh,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}
