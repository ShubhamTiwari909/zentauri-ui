"use client";

import { useState } from "react";
import { CopyButton } from "@zentauri-ui/zentauri-components/ui/copy-button";
import {
  TagInput,
  tagInputAppearances,
  type TagInputAppearance,
} from "@zentauri-ui/zentauri-components/ui/tag-input";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

const sample =
  "alex@example.com,\nwrong-address;\nsam@example.com\nALEX@example.com";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailExample(appearance: TagInputAppearance) {
  return `"use client";

import { TagInput } from "@zentauri-ui/zentauri-components/ui/tag-input";

const emailPattern = ${emailPattern};

export default function InviteRecipients() {
  return (
    <TagInput
      appearance="${appearance}"
      label="Email addresses"
      name="recipients"
      inputMode="email"
      autoComplete="off"
      placeholder="Paste or type emails"
      getTagKey={(email) => email.toLowerCase()}
      validateTag={(email) =>
        emailPattern.test(email) ? undefined : "Enter a valid email address."
      }
    />
  );
}`;
}

export function EmailTagDemo() {
  const [appearance, setAppearance] = useState<TagInputAppearance>("default");

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) =>
            setAppearance(event.target.value as TagInputAppearance)
          }
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {tagInputAppearances.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={emailExample(appearance)}>
        <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-4 text-slate-900 sm:p-6 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50">
          <TagInput
            appearance={appearance}
            label="Email addresses"
            description="Separate pasted addresses with commas, semicolons, or new lines."
            name="recipients"
            inputMode="email"
            autoComplete="off"
            placeholder="Paste or type emails"
            getTagKey={(email) => email.toLowerCase()}
            validateTag={(email) =>
              emailPattern.test(email)
                ? undefined
                : "Enter a valid email address."
            }
          />
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Sample addresses</p>
              <CopyButton
                value={sample}
                label="Copy sample"
                iconOnly={false}
                size="sm"
                appearance="outline"
              />
            </div>
            <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-xs leading-5 text-slate-600 dark:text-slate-400">
              {sample}
            </pre>
          </div>
        </div>
      </PreviewCodeShowcase>
    </div>
  );
}
