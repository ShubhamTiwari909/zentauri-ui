"use client";

import { useId } from "react";
import { useClipboard } from "@zentauri-ui/zentauri-components/hooks/useClipboard";
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
  InputGroupButton,
  inputGroupAppearances,
} from "@zentauri-ui/zentauri-components/ui/input-group";

import { AppearanceShowcase } from "@/components/preview/appearance-showcase";

const host = "https://api.example.com";
const endpoint = "/v1/orders";

function Example({
  appearance,
}: {
  appearance: (typeof inputGroupAppearances)[number];
}) {
  const fieldId = useId();
  const { copy, copied, error } = useClipboard();

  return (
    <div className="max-w-xl space-y-2">
      <label htmlFor={fieldId} className="text-sm font-medium">
        Orders API endpoint
      </label>
      <InputGroup appearance={appearance}>
        <InputGroupInput
          id={fieldId}
          value={endpoint}
          readOnly
          className="font-mono"
        />
        <InputGroupAddon
          align="inline-start"
          className="hidden font-mono sm:inline-flex"
        >
          {host}
        </InputGroupAddon>
        <InputGroupButton onClick={() => void copy(host + endpoint)}>
          {copied ? "Copied" : "Copy URL"}
        </InputGroupButton>
      </InputGroup>
      <p role="status" className="text-sm">
        {error
          ? "Could not copy the URL."
          : copied
            ? "Endpoint copied to clipboard."
            : host + endpoint}
      </p>
    </div>
  );
}

const exampleCode = `"use client";

import { useId } from "react";
import { useClipboard } from "@zentauri-ui/zentauri-components/hooks/useClipboard";
import { InputGroup, InputGroupInput, InputGroupAddon, InputGroupButton } from "@zentauri-ui/zentauri-components/ui/input-group";

const host = "https://api.example.com";
const endpoint = "/v1/orders";

export default function Example() {
  const appearance = "__APPEARANCE__";
  const fieldId = useId();
  const { copy, copied, error } = useClipboard();

  return (
    <div className="max-w-xl space-y-2">
      <label htmlFor={fieldId} className="text-sm font-medium">Orders API endpoint</label>
      <InputGroup appearance={appearance}>
        <InputGroupInput id={fieldId} value={endpoint} readOnly className="font-mono" />
        <InputGroupAddon align="inline-start" className="hidden font-mono sm:inline-flex">{host}</InputGroupAddon>
        <InputGroupButton onClick={() => void copy(host + endpoint)}>{copied ? "Copied" : "Copy URL"}</InputGroupButton>
      </InputGroup>
      <p role="status" className="text-sm">{error ? "Could not copy the URL." : copied ? "Endpoint copied to clipboard." : host + endpoint}</p>
    </div>
  );
}`;

export function InputGroupDemo() {
  return (
    <AppearanceShowcase
      appearances={inputGroupAppearances}
      initialAppearance="default"
      code={(appearance) => exampleCode.replace("__APPEARANCE__", appearance)}
    >
      {(appearance) => <Example appearance={appearance} />}
    </AppearanceShowcase>
  );
}
