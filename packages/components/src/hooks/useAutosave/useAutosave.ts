"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../useIsomorphicLayoutEffect";

export type UseAutosaveOptions<T> = {
  save: (value: T, signal: AbortSignal) => Promise<void>;
  delay?: number;
};

export type AutosaveStatus = "idle" | "dirty" | "saving" | "saved" | "failed";

type Snapshot<T> = { value: T; saved: boolean };
type Failure<T> = { value: T; error: unknown };

export function useAutosave<T>(
  value: T,
  { save, delay = 500 }: UseAutosaveOptions<T>,
) {
  const [snapshot, setSnapshot] = useState<Snapshot<T>>({
    value,
    saved: false,
  });
  const [failure, setFailure] = useState<Failure<T> | null>(null);
  const [saving, setSaving] = useState(false);
  const active = useRef<AbortController | null>(null);
  const saveRef = useRef(save);
  const isDirty = !Object.is(value, snapshot.value);
  const currentFailure =
    failure && Object.is(failure.value, value) ? failure : null;

  useIsomorphicLayoutEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(
    () => () => {
      const controller = active.current;
      active.current = null;
      controller?.abort();
    },
    [],
  );

  useEffect(() => {
    if (!isDirty || saving || currentFailure) return;
    const timer = setTimeout(
      async () => {
        const controller = new AbortController();
        active.current = controller;
        setSaving(true);
        setFailure(null);
        try {
          await saveRef.current(value, controller.signal);
          if (active.current === controller)
            setSnapshot({ value, saved: true });
        } catch (error) {
          if (active.current === controller) setFailure({ value, error });
        } finally {
          if (active.current === controller) {
            active.current = null;
            setSaving(false);
          }
        }
      },
      Math.max(0, delay),
    );
    return () => clearTimeout(timer);
  }, [currentFailure, delay, isDirty, saving, value]);

  const retry = useCallback(() => setFailure(null), []);
  let status: AutosaveStatus = snapshot.saved ? "saved" : "idle";
  if (isDirty) status = currentFailure ? "failed" : "dirty";
  if (saving) status = "saving";

  return { status, isDirty, error: currentFailure?.error, retry };
}
