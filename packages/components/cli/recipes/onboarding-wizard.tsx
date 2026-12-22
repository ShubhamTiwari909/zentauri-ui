"use client";

import { useEffect, useRef, useState } from "react";
import {
  Wizard,
  WizardStep,
  WizardProgress,
  useWizard,
} from "@zentauri-ui/zentauri-components/ui/wizard";
import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

function Setup() {
  const { currentStep, previous, next, isFirst, finish, steps } = useWizard();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [error, setError] = useState<string>();
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef(currentStep);
  useEffect(() => {
    if (lastStep.current !== currentStep) heading.current?.focus();
    lastStep.current = currentStep;
  }, [currentStep]);
  const review = currentStep === 2;
  return (
    <form
      noValidate
      className="min-w-0 space-y-5 p-4 [&_label]:text-slate-800 dark:[&_label]:text-slate-100"
      onSubmit={(event) => {
        event.preventDefault();
        if (review) {
          finish();
          return;
        }
        if (!(isFirst ? name : team).trim()) {
          setError(
            isFirst ? "Enter your display name." : "Enter a workspace name.",
          );
          field.current?.focus();
          return;
        }
        setError(undefined);
        next();
      }}
    >
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold">
        Step {currentStep + 1} of 3 · {steps[currentStep]?.title}
      </h2>
      <WizardProgress variant="bar" />
      <WizardStep id="profile" title="Your profile">
        <Input
          ref={field}
          label="Display name"
          required
          autoComplete="name"
          value={name}
          appearance={error ? "error" : "default"}
          errorMessage={error}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
          }}
        />
      </WizardStep>
      <WizardStep id="workspace" title="Your workspace">
        <Input
          ref={field}
          label="Workspace name"
          required
          value={team}
          appearance={error ? "error" : "default"}
          errorMessage={error}
          onChange={(e) => {
            setTeam(e.target.value);
            setError(undefined);
          }}
        />
      </WizardStep>
      <WizardStep id="review" title="Review details">
        <dl className="space-y-3 text-sm">
          <div>
            <dt>Display name</dt>
            <dd className="break-words font-semibold">{name.trim()}</dd>
          </div>
          <div>
            <dt>Workspace name</dt>
            <dd className="break-words font-semibold">{team.trim()}</dd>
          </div>
        </dl>
      </WizardStep>
      <div className="flex flex-wrap gap-2">
        {!isFirst && (
          <Button
            type="button"
            appearance="outline"
            onClick={() => {
              setError(undefined);
              previous();
            }}
          >
            Back
          </Button>
        )}
        <Button type="submit">{review ? "Finish setup" : "Continue"}</Button>
      </div>
    </form>
  );
}
export default function OnboardingWizard() {
  const [done, setDone] = useState(false);
  return (
    <div className="mx-auto max-w-md space-y-4 text-slate-950 dark:text-slate-50">
      {done ? (
        <>
          <p role="status">Setup complete. Your demo workspace is ready.</p>
          <Button type="button" onClick={() => setDone(false)}>
            Start over
          </Button>
        </>
      ) : (
        <Wizard linear onFinish={() => setDone(true)}>
          <Setup />
        </Wizard>
      )}
    </div>
  );
}
