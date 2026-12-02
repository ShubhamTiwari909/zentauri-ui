"use client";

import { useEffect, useRef, useState } from "react";
import {
  ConfirmationDialog,
  confirmationDialogAppearances,
  type ConfirmationDialogAppearance,
} from "@zentauri-ui/zentauri-components/ui/confirmation-dialog";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

function deleteExample(appearance: ConfirmationDialogAppearance) {
  return `"use client";

import { ConfirmationDialog } from "@zentauri-ui/zentauri-components/ui/confirmation-dialog";

export default function DeleteProject({ projectId }: { projectId: string }) {
  return (
    <ConfirmationDialog
      appearance="${appearance}"
      triggerLabel="Delete project"
      title="Delete this project?"
      description="This permanently removes the project and its settings."
      confirmLabel="Delete project"
      pendingLabel="Deleting…"
      errorMessage="The project could not be deleted. Try again."
      onConfirm={async () => {
        const response = await fetch("/api/projects/" + encodeURIComponent(projectId), {
          method: "DELETE",
        });
        if (!response.ok) throw new Error("Delete failed");
      }}
    />
  );
}`;
}

export function AsyncDeleteDemo() {
  const [appearance, setAppearance] =
    useState<ConfirmationDialogAppearance>("default");
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const resetButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (deleted && !open) resetButton.current?.focus();
  }, [deleted, open]);

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as ConfirmationDialogAppearance)
          }
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {confirmationDialogAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={deleteExample(appearance)}>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-5 text-slate-900 sm:px-6 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold">Northwind inventory</h3>
              <p
                role="status"
                className="mt-1 text-sm text-slate-600 dark:text-slate-400"
              >
                {deleted ? "Project deleted" : "4 reports and 2 saved views"}
              </p>
            </div>
            {deleted && (
              <Button
                ref={resetButton}
                appearance="outline"
                size="sm"
                onClick={() => setDeleted(false)}
              >
                Reset example
              </Button>
            )}
            <ConfirmationDialog
              appearance={appearance}
              open={open}
              onOpenChange={setOpen}
              triggerLabel={deleted ? undefined : "Delete project"}
              title="Delete Northwind inventory?"
              description="This permanently removes the project, its 4 reports, and its 2 saved views."
              confirmLabel="Delete project"
              pendingLabel="Deleting…"
              errorMessage="The project could not be deleted. Try again."
              onConfirm={async () => {
                const shouldFail = failNext;
                setFailNext(false);
                await new Promise((resolve) => setTimeout(resolve, 800));
                if (shouldFail) throw new Error("Simulated request failure");
                setDeleted(true);
              }}
            />
          </div>
          {!deleted && (
            <label className="mt-4 flex w-fit items-center gap-2 border-t border-slate-200 pt-3 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <input
                type="checkbox"
                checked={failNext}
                onChange={(event) => setFailNext(event.target.checked)}
                className="size-4 accent-blue-600"
              />
              Fail the next request
            </label>
          )}
        </div>
      </PreviewCodeShowcase>
    </div>
  );
}
