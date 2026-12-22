"use client";

import { useRef, useState } from "react";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";
import { OTPInput } from "@zentauri-ui/zentauri-components/ui/otp-input";

// UI fixtures only. A real application must issue and verify challenges on its server.
export default function LoginOTP() {
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [verified, setVerified] = useState(false);
  const digits = useRef<HTMLDivElement>(null);
  const sample = String(381425 + challenge).slice(-6);
  function reset() {
    setChallenge(0);
    setCode("");
    setError(undefined);
    setVerified(false);
  }
  return (
    <div className="mx-auto max-w-sm space-y-4 text-slate-950 dark:text-slate-50">
      <h2 className="text-xl font-semibold">
        {verified
          ? "Signed in to the demo"
          : challenge
            ? "Check your code"
            : "Sign in with email"}
      </h2>
      <p className="text-sm">
        Demo only. No email is sent and no session is created.
      </p>
      {!challenge ? (
        <form
          className="space-y-4 [&_label]:text-slate-800 dark:[&_label]:text-slate-100"
          onSubmit={(event) => {
            event.preventDefault();
            setChallenge(1);
          }}
        >
          <Input
            type="email"
            label="Email address"
            placeholder="alex@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit">Send code</Button>
        </form>
      ) : (
        <>
          <p className="break-all text-sm">{email}</p>
          {verified ? (
            <Button
              type="button"
              onClick={() => {
                reset();
                setEmail("");
              }}
            >
              Sign out
            </Button>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (code === sample) {
                  setVerified(true);
                  setCode("");
                  return;
                }
                setError(
                  code.length < 6
                    ? "Enter all six digits."
                    : "Incorrect code. Try the latest demo code.",
                );
                setCode("");
                digits.current?.querySelector("input")?.focus();
              }}
            >
              <p role="status" className="text-sm">
                {challenge > 1 ? "New demo code" : "Demo code"}{" "}
                <strong className="font-mono tracking-widest">{sample}</strong>
              </p>
              <OTPInput
                key={challenge}
                ref={digits}
                autoFocus
                size="sm"
                length={6}
                label="Verification code"
                value={code}
                onValueChange={(v) => {
                  setCode(v);
                  setError(undefined);
                }}
                errorMessage={
                  error ? <span role="alert">{error}</span> : undefined
                }
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit">Verify code</Button>
                <Button
                  type="button"
                  appearance="outline"
                  onClick={() => {
                    setChallenge((n) => n + 1);
                    setCode("");
                    setError(undefined);
                  }}
                >
                  Resend code
                </Button>
                <Button type="button" appearance="outline" onClick={reset}>
                  Change email
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
