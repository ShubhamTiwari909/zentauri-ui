"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  zuiUploadQueueError,
  zuiUploadQueuePicker,
} from "../../design-system/upload-queue";
import { cn } from "../../lib/utils";
import { Button } from "../buttons";
import { FileUpload } from "../file-upload";
import { Progress } from "../progress";
import type { UploadQueueProps } from "./types";
import { uploadQueueRowVariants, uploadQueueVariants } from "./variants";

type Entry = {
  id: string;
  file: File;
  upload: UploadQueueProps["upload"];
  status: "Queued" | "Uploading" | "Cancelled" | "Failed" | "Uploaded";
  percent: number;
  error?: string;
};

function accepts(file: File, accept: string) {
  const rules = accept
    .toLowerCase()
    .split(",")
    .map((rule) => rule.trim())
    .filter(Boolean);
  return (
    !rules.length ||
    rules.some((rule) => {
      if (rule.startsWith(".")) return file.name.toLowerCase().endsWith(rule);
      return rule.endsWith("/*")
        ? file.type.startsWith(rule.slice(0, -1))
        : file.type === rule;
    })
  );
}

export function UploadQueueBase({
  upload,
  accept = "",
  maxFileSize,
  concurrency = 2,
  label = "Upload queue",
  className,
}: UploadQueueProps) {
  const prefix = useId();
  const sequence = useRef(0);
  const active = useRef(new Map<string, AbortController>());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const limit = Number.isFinite(concurrency)
    ? Math.max(1, Math.floor(concurrency))
    : 2;

  function add(files: File[]) {
    const rejected: string[] = [];
    const next: Entry[] = [];
    for (const file of files) {
      if (!accepts(file, accept))
        rejected.push(file.name + " is not an accepted file type.");
      else if (maxFileSize !== undefined && file.size > maxFileSize)
        rejected.push(file.name + " exceeds the size limit.");
      else
        next.push({
          id: prefix + "-" + ++sequence.current,
          file,
          upload,
          status: "Queued",
          percent: 0,
        });
    }
    setErrors(rejected);
    setEntries((current) => [...current, ...next]);
  }

  useEffect(() => {
    const attempts = active.current;
    return () => {
      for (const controller of attempts.values()) controller.abort();
      attempts.clear();
    };
  }, []);

  useEffect(() => {
    const attempts = active.current;
    for (const entry of entries) {
      if (attempts.size >= limit) break;
      if (entry.status !== "Queued" || attempts.has(entry.id)) continue;
      const controller = new AbortController();
      const { id, file } = entry;
      attempts.set(id, controller);
      function update(patch: Partial<Entry>) {
        if (attempts.get(id) !== controller) return;
        setEntries((current) =>
          current.map((item) =>
            item.id === id ? { ...item, ...patch } : item,
          ),
        );
      }
      async function start() {
        if (controller.signal.aborted) return;
        update({ status: "Uploading" });
        try {
          await entry.upload(file, {
            id,
            signal: controller.signal,
            onProgress(percent) {
              if (Number.isFinite(percent))
                update({
                  percent: Math.round(Math.min(100, Math.max(0, percent))),
                });
            },
          });
          update({ status: "Uploaded", percent: 100 });
        } catch (error) {
          update({
            status: "Failed",
            error:
              error instanceof Error && error.message
                ? error.message
                : "Upload failed.",
          });
        } finally {
          if (attempts.get(id) === controller) attempts.delete(id);
        }
      }
      queueMicrotask(() => void start());
    }
  }, [entries, limit]);

  function stop(id: string, remove = false) {
    const controller = active.current.get(id);
    active.current.delete(id);
    controller?.abort();
    setEntries((current) =>
      remove
        ? current.filter((item) => item.id !== id)
        : current.map((item) =>
            item.id === id ? { ...item, status: "Cancelled" } : item,
          ),
    );
  }

  return (
    <section
      data-slot="upload-queue"
      aria-label={label}
      className={cn(uploadQueueVariants(), className)}
    >
      <FileUpload
        multiple
        accept={accept}
        onFiles={add}
        className={zuiUploadQueuePicker}
      >
        <span className="text-sm font-semibold">Drop files or browse</span>
        {(accept || maxFileSize !== undefined) && (
          <span className="wrap-anywhere text-xs">
            {[
              accept,
              maxFileSize !== undefined
                ? `Up to ${maxFileSize.toLocaleString("en-US")} bytes each`
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        )}
      </FileUpload>
      {errors.length > 0 && (
        <div role="alert" className={zuiUploadQueueError}>
          {errors.map((error, index) => (
            <p key={index}>{error}</p>
          ))}
        </div>
      )}
      <p role="status" className="text-sm" aria-atomic="true">
        {entries.length
          ? `${entries.filter((item) => item.status === "Uploaded").length} of ${entries.length} uploaded · ${entries.filter((item) => item.status === "Failed").length} failed · ${entries.filter((item) => item.status === "Cancelled").length} cancelled`
          : "No files queued"}
      </p>
      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((item) => {
            const busy =
              item.status === "Uploading" || item.status === "Queued";
            return (
              <li
                key={item.id}
                data-status={item.status}
                className={uploadQueueRowVariants()}
              >
                <div className="min-w-0 flex-[1_1_12rem] space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-1">
                    <span className="min-w-0 wrap-anywhere text-sm font-medium">
                      {item.file.name}
                    </span>
                    <span className="text-xs tabular-nums">
                      {item.status}
                      {item.status === "Uploading" ? ` · ${item.percent}%` : ""}
                    </span>
                  </div>
                  {busy && (
                    <Progress
                      label={`Upload ${item.file.name}`}
                      value={item.percent}
                      max={100}
                    />
                  )}
                  {item.error && (
                    <p className={zuiUploadQueueError}>{item.error}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {busy ? (
                    <Button
                      type="button"
                      size="sm"
                      appearance="outline"
                      aria-label={`Cancel ${item.file.name}`}
                      onClick={() => stop(item.id)}
                    >
                      Cancel
                    </Button>
                  ) : (
                    item.status !== "Uploaded" && (
                      <Button
                        type="button"
                        size="sm"
                        aria-label={`Retry ${item.file.name}`}
                        onClick={() =>
                          setEntries((current) =>
                            current.map((row) =>
                              row.id === item.id
                                ? {
                                    ...row,
                                    status: "Queued",
                                    percent: 0,
                                    error: undefined,
                                  }
                                : row,
                            ),
                          )
                        }
                      >
                        Retry
                      </Button>
                    )
                  )}
                  <Button
                    type="button"
                    size="sm"
                    appearance="ghost"
                    aria-label={`Remove ${item.file.name}`}
                    onClick={() => stop(item.id, true)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
