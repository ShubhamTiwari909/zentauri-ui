"use client";

import { useCallback, useSyncExternalStore } from "react";

export type QueryStateOptions = {
  defaultValue?: string;
  history?: "push" | "replace";
  /** Set false when a framework's native history integration supplies its own state. */
  preserveHistoryState?: boolean;
};

const queryChange = "zentauri:query-state-change";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(queryChange, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(queryChange, onChange);
  };
}

/** Stores a string in one URL search parameter. Pass null to remove it. */
export function useQueryState(
  key: string,
  {
    defaultValue = "",
    history = "replace",
    preserveHistoryState = true,
  }: QueryStateOptions = {},
) {
  const value = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(key) ?? defaultValue,
    () => defaultValue,
  );

  const setValue = useCallback(
    (next: string | null) => {
      const url = new URL(window.location.href);
      if (next === null) url.searchParams.delete(key);
      else if (url.searchParams.get(key) === next) return;
      else url.searchParams.set(key, next);
      if (url.href === window.location.href) return;

      const method = history === "push" ? "pushState" : "replaceState";
      window.history[method](
        preserveHistoryState ? window.history.state : null,
        "",
        url,
      );
      window.dispatchEvent(new Event(queryChange));
    },
    [history, key, preserveHistoryState],
  );

  return [value, setValue] as const;
}
