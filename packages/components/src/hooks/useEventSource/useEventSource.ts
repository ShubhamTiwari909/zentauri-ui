"use client";

import { useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../useIsomorphicLayoutEffect";

export type EventSourceStatus =
  | "idle"
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed";

export type UseEventSourceOptions<T> = {
  withCredentials?: boolean;
  /** Defaults to the browser's standard "message" event. */
  event?: string;
  parse?: (data: string, event: MessageEvent<string>) => T;
};

export type EventSourceState<T> = {
  status: EventSourceStatus;
  data: T | undefined;
  error: unknown;
};

export function useEventSource(
  url: string | URL | null,
  options?: UseEventSourceOptions<string>,
): EventSourceState<string>;
export function useEventSource<T>(
  url: string | URL | null,
  options: UseEventSourceOptions<T> & {
    parse: NonNullable<UseEventSourceOptions<T>["parse"]>;
  },
): EventSourceState<T>;
export function useEventSource<T>(
  url: string | URL | null,
  {
    withCredentials = false,
    event = "message",
    parse,
  }: UseEventSourceOptions<T> = {},
): EventSourceState<T | string> {
  const href = url?.toString();
  const key = href ? JSON.stringify([href, withCredentials, event]) : "";
  const [snapshot, setSnapshot] = useState<{
    key: string;
    state: EventSourceState<T | string>;
  }>();
  const parseRef = useRef(parse);

  useIsomorphicLayoutEffect(() => {
    parseRef.current = parse;
  }, [parse]);

  useEffect(() => {
    if (!href) return;
    let source: EventSource;
    try {
      source = new EventSource(href, { withCredentials });
    } catch (error) {
      setSnapshot({ key, state: { status: "closed", data: undefined, error } });
      return;
    }

    function update(status: EventSourceStatus, error?: unknown) {
      setSnapshot((previous) => ({
        key,
        state: {
          status,
          data: previous?.key === key ? previous.state.data : undefined,
          error,
        },
      }));
    }

    function onOpen() {
      update("open");
    }
    function onError(error: Event) {
      update(
        source.readyState === EventSource.CLOSED ? "closed" : "reconnecting",
        error,
      );
    }
    function onMessage(message: Event) {
      if (!("data" in message)) return;
      const received = message as MessageEvent<string>;
      try {
        const data = parseRef.current
          ? parseRef.current(received.data, received)
          : received.data;
        setSnapshot({ key, state: { status: "open", data, error: undefined } });
      } catch (error) {
        update("open", error);
      }
    }

    setSnapshot({
      key,
      state: { status: "connecting", data: undefined, error: undefined },
    });
    source.addEventListener("open", onOpen);
    source.addEventListener("error", onError);
    source.addEventListener(event, onMessage);
    return () => {
      source.removeEventListener("open", onOpen);
      source.removeEventListener("error", onError);
      source.removeEventListener(event, onMessage);
      source.close();
    };
  }, [event, href, key, withCredentials]);

  if (key && snapshot?.key === key) return snapshot.state;
  return {
    status: key ? "connecting" : "idle",
    data: undefined,
    error: undefined,
  };
}
