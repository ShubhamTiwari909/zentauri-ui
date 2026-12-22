"use client";

import { useRef, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";

type Stage = "request" | "inbox" | "expired" | "reset" | "done";

// Simulated transitions only. The application server must validate and consume
// reset tokens and apply the password policy before changing any account.
export default function AccountRecovery() {
  const [stage, setStage] = useState<Stage>("request");
  const [error, setError] = useState<"short" | "mismatch">();
  const password = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLInputElement>(null);
  function go(next: Stage) {
    setError(undefined);
    setStage(next);
  }
  return (
    <div className="mx-auto max-w-sm space-y-4 text-slate-950 dark:text-slate-50 [&_label]:text-slate-800 dark:[&_label]:text-slate-100">
      <h2 className="text-lg font-semibold">Recover your account</h2>
      <p className="text-sm">
        Local demo. Use sample details only. No email is sent or account
        changed.
      </p>
      {stage === "request" && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            go("inbox");
          }}
        >
          <Input
            label="Account email"
            type="email"
            autoComplete="email"
            placeholder="alex@example.com"
            required
          />
          <Button type="submit">Request reset link</Button>
        </form>
      )}
      {stage === "inbox" && (
        <div className="space-y-4">
          <p role="status">
            If this address has an account, a reset link will arrive shortly.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => go("reset")}>
              Open demo link
            </Button>
            <Button
              type="button"
              appearance="outline"
              onClick={() => go("expired")}
            >
              Try expired link
            </Button>
          </div>
        </div>
      )}
      {stage === "expired" && (
        <>
          <p role="alert">
            This link has expired. Request a new link to continue.
          </p>
          <Button type="button" onClick={() => go("inbox")}>
            Request another link
          </Button>
        </>
      )}
      {stage === "reset" && (
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const first = password.current;
            const second = confirmation.current;
            if (!first || !second) return;
            if (first.value.length < 12) {
              setError("short");
              first.focus();
              return;
            }
            if (first.value !== second.value) {
              setError("mismatch");
              second.focus();
              return;
            }
            e.currentTarget.reset();
            go("done");
          }}
        >
          <p className="text-sm">
            Use at least 12 characters for this example.
          </p>
          <div>
            <Input
              ref={password}
              type="password"
              label="New demo password"
              autoComplete="new-password"
              required
              autoFocus
              appearance={error === "short" ? "error" : "default"}
              errorMessage={
                error === "short" ? "Enter at least 12 characters." : undefined
              }
              onChange={() => setError(undefined)}
            />
          </div>
          <div>
            <Input
              ref={confirmation}
              type="password"
              label="Confirm demo password"
              autoComplete="new-password"
              required
              appearance={error === "mismatch" ? "error" : "default"}
              errorMessage={
                error === "mismatch" ? "The passwords do not match." : undefined
              }
              onChange={() => {
                if (error === "mismatch") setError(undefined);
              }}
            />
          </div>
          <Button type="submit">Reset demo password</Button>
        </form>
      )}
      {stage === "done" && (
        <p role="status">Demo reset complete. No password was saved.</p>
      )}
      {stage !== "request" && (
        <Button
          type="button"
          appearance="outline"
          onClick={() => go("request")}
        >
          {stage === "done" ? "Start over" : "Cancel recovery"}
        </Button>
      )}
    </div>
  );
}
