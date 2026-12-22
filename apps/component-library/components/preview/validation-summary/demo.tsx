"use client";

import { useId, useState } from "react";
import { ValidationSummary } from "@zentauri-ui/zentauri-components/ui/validation-summary";
import { Input } from "@zentauri-ui/zentauri-components/ui/inputs";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";

export function ValidationSummaryDemo() {
  const nameId = useId();
  const teamId = useId();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);
  const problems = [
    { fieldId: nameId, message: "Enter your display name.", value: name },
    { fieldId: teamId, message: "Enter your workspace name.", value: team },
  ].filter((field) => !field.value.trim());
  const errors = attempt ? problems : [];
  return (
    <form
      noValidate
      className="mx-auto max-w-md space-y-4 [&_label]:text-slate-800 dark:[&_label]:text-slate-100"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(!problems.length);
        setAttempt(problems.length ? attempt + 1 : 0);
      }}
    >
      <ValidationSummary errors={errors} focusKey={attempt} />
      <div>
        <Input
          required
          id={nameId}
          label="Display name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          appearance={attempt && !name.trim() ? "error" : "default"}
          errorMessage="Enter your display name."
        />
      </div>
      <div>
        <Input
          required
          id={teamId}
          label="Workspace name"
          value={team}
          onChange={(e) => {
            setTeam(e.target.value);
            setSaved(false);
          }}
          appearance={attempt && !team.trim() ? "error" : "default"}
          errorMessage="Enter your workspace name."
        />
      </div>
      <Button type="submit">Save profile</Button>
      {saved && <p role="status">Demo profile saved.</p>}
    </form>
  );
}
