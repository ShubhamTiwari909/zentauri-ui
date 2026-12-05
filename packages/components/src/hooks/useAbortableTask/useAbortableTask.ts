"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AbortableTask<Args extends unknown[], Result> = (
  signal: AbortSignal,
  ...args: Args
) => Promise<Result>;

export type AbortableTaskState<Result> =
  | {
      status: "idle" | "pending" | "cancelled";
      data: undefined;
      error: undefined;
    }
  | { status: "success"; data: Result; error: undefined }
  | { status: "error"; data: undefined; error: unknown };

export function useAbortableTask<Args extends unknown[], Result>(
  task: AbortableTask<Args, Result>,
) {
  const active = useRef<AbortController | null>(null);
  const lastArgs = useRef<Args | undefined>(undefined);
  const [state, setState] = useState<AbortableTaskState<Result>>({
    status: "idle",
    data: undefined,
    error: undefined,
  });

  useEffect(
    () => () => {
      const controller = active.current;
      active.current = null;
      controller?.abort();
    },
    [],
  );

  const run = useCallback(
    async (...args: Args) => {
      const previous = active.current;
      const controller = new AbortController();
      active.current = controller;
      lastArgs.current = args;
      previous?.abort();
      setState({ status: "pending", data: undefined, error: undefined });
      try {
        const data = await task(controller.signal, ...args);
        if (active.current === controller)
          setState({ status: "success", data, error: undefined });
      } catch (error) {
        if (active.current === controller)
          setState({ status: "error", data: undefined, error });
      } finally {
        if (active.current === controller) active.current = null;
      }
    },
    [task],
  );

  const cancel = useCallback(() => {
    const controller = active.current;
    if (!controller) return;
    active.current = null;
    controller.abort();
    setState({ status: "cancelled", data: undefined, error: undefined });
  }, []);

  const retry = useCallback(() => {
    if (lastArgs.current) return run(...lastArgs.current);
  }, [run]);

  return { ...state, run, cancel, retry };
}
