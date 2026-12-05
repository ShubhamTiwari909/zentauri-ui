"use client";

import { useEffect, useRef, useState } from "react";
import { useAutosave } from "@zentauri-ui/zentauri-components/hooks/useAutosave";
import { StatusTransition } from "@zentauri-ui/zentauri-components/animations/status-transition";
import {
  PermissionProvider,
  usePermission,
} from "@zentauri-ui/zentauri-components/permission";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import {
  Card,
  CardBody,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@zentauri-ui/zentauri-components/ui/card";
import { ConfirmationDialog } from "@zentauri-ui/zentauri-components/ui/confirmation-dialog";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@zentauri-ui/zentauri-components/ui/field";
import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";
import { Toggle } from "@zentauri-ui/zentauri-components/ui/toggle";

type Settings = { name: string; digest: boolean };
const initialSettings: Settings = {
  name: "Northstar Operations",
  digest: true,
};
const storageKey = "zentauri-demo:workspace-settings:v1";
const editPermission = "workspace.settings.edit";
const access = {
  owner: { roles: ["owner"], permissions: [editPermission] },
  viewer: { roles: ["viewer"], permissions: [] },
};

function readSettings(): Settings {
  try {
    const value: Partial<Settings> | null = JSON.parse(
      window.localStorage.getItem(storageKey) ?? "null",
    );
    if (
      value &&
      typeof value.name === "string" &&
      typeof value.digest === "boolean"
    ) {
      return { name: value.name, digest: value.digest };
    }
  } catch {
    // The demo starts with its defaults when local storage is unavailable.
  }
  return initialSettings;
}

export function WorkspaceSettings() {
  const [initial, setInitial] = useState<Settings | null>(null);
  const [role, setRole] = useState<keyof typeof access>("owner");

  useEffect(() => {
    setInitial(readSettings());
  }, []);

  return (
    <PermissionProvider {...access[role]}>
      <div className="space-y-5">
        <div
          role="group"
          aria-label="Demo role"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="mr-2 text-sm font-medium">Demo role</span>
          {(["owner", "viewer"] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              appearance={role === option ? "default" : "outline"}
              aria-pressed={role === option}
              onClick={() => setRole(option)}
            >
              {option === "owner" ? "Owner" : "Viewer"}
            </Button>
          ))}
        </div>
        {initial ? (
          <SettingsEditor initial={initial} />
        ) : (
          <p role="status">Loading preferences…</p>
        )}
      </div>
    </PermissionProvider>
  );
}

function SettingsEditor({ initial }: { initial: Settings }) {
  const canEdit = usePermission(editPermission);
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [resetOpen, setResetOpen] = useState(false);
  const failNext = useRef(false);
  const autosave = useAutosave(draft, {
    delay: 500,
    async save(value, signal) {
      await new Promise<void>((resolve) => setTimeout(resolve, 280));
      signal.throwIfAborted();
      if (!value.name.trim()) throw new Error("Enter a workspace name.");
      if (failNext.current) {
        failNext.current = false;
        throw new Error("The demo save failed. Your draft is still here.");
      }
      window.localStorage.setItem(storageKey, JSON.stringify(value));
      setSaved(value);
    },
  });
  const statusLabels = {
    idle: "Preferences up to date",
    dirty: "Changes waiting to save",
    saving: "Saving preferences…",
    saved: "Preferences saved",
    failed: "Could not save preferences",
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <Card appearance="default" rounded="lg" className="min-w-0">
        <CardHeader>
          <CardTitle as="h2">General preferences</CardTitle>
          <CardDescription>
            {canEdit
              ? "Edits save automatically when you pause."
              : "Viewers can read settings. Switch to Owner to edit."}
          </CardDescription>
        </CardHeader>
        <CardBody className="space-y-5">
          <Field
            disabled={!canEdit}
            required
            invalid={autosave.status === "failed" && !draft.name.trim()}
          >
            <FieldLabel>Workspace name</FieldLabel>
            <FieldControl>
              <Input
                value={draft.name}
                maxLength={64}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
              />
            </FieldControl>
            <FieldDescription>
              The name displayed on workspace reports.
            </FieldDescription>
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-current/15 pt-4">
            <div>
              <p id="weekly-digest-label" className="font-medium">
                Weekly digest
              </p>
              <p className="text-sm opacity-80">
                Include activity in the weekly summary.
              </p>
            </div>
            <Toggle
              aria-labelledby="weekly-digest-label"
              checked={draft.digest}
              disabled={!canEdit}
              onCheckedChange={(digest) => setDraft({ ...draft, digest })}
            />
          </div>
          {autosave.status === "failed" && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {autosave.error instanceof Error
                ? autosave.error.message
                : "Save failed. Try again."}
            </p>
          )}
          {canEdit && (
            <div className="flex flex-wrap gap-2 border-t border-current/15 pt-4">
              <Button
                size="sm"
                appearance="outline"
                disabled={autosave.status === "saving" || !draft.name.trim()}
                onClick={() => {
                  failNext.current = true;
                  setDraft({ ...draft, digest: !draft.digest });
                }}
              >
                Simulate save failure
              </Button>
              {autosave.status === "failed" && (
                <Button
                  size="sm"
                  onClick={autosave.retry}
                  disabled={!draft.name.trim()}
                >
                  Retry save
                </Button>
              )}
              <Button
                size="sm"
                appearance="destructive"
                onClick={() => setResetOpen(true)}
              >
                Reset settings
              </Button>
              <ConfirmationDialog
                open={resetOpen}
                onOpenChange={setResetOpen}
                title="Reset workspace settings?"
                description="This restores the demo workspace name and weekly digest preference."
                confirmLabel="Reset preferences"
                cancelLabel="Keep settings"
                onConfirm={() => {
                  failNext.current = false;
                  setDraft(initialSettings);
                }}
              />
            </div>
          )}
        </CardBody>
      </Card>
      <Card appearance="default" rounded="lg" className="min-w-0">
        <CardHeader>
          <CardTitle as="h2">Saved preferences</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          <StatusTransition
            status={autosave.status}
            label={statusLabels[autosave.status]}
            className="text-sm font-medium"
          />
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="opacity-75">Workspace name</dt>
              <dd className="mt-1 wrap-anywhere font-medium">{saved.name}</dd>
            </div>
            <div>
              <dt className="opacity-75">Weekly digest</dt>
              <dd className="mt-1 font-medium">
                {saved.digest ? "On" : "Off"}
              </dd>
            </div>
          </dl>
        </CardBody>
      </Card>
    </div>
  );
}
