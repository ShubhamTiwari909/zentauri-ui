"use client";

import { useState, type ReactNode } from "react";

import PreviewCodeShowcase from "@/components/code-showcase/PreviewCodeShowcase";

type AppearanceShowcaseProps<Appearance extends string> = {
  appearances: readonly Appearance[];
  initialAppearance: Appearance;
  code: (appearance: Appearance) => string;
  children: (appearance: Appearance) => ReactNode;
};

export function AppearanceShowcase<Appearance extends string>({
  appearances,
  initialAppearance,
  code,
  children,
}: AppearanceShowcaseProps<Appearance>) {
  const [appearance, setAppearance] = useState(initialAppearance);

  return (
    <div className="space-y-4">
      <label className="flex w-fit flex-wrap items-center gap-2 text-sm font-medium">
        Appearance
        <select
          value={appearance}
          onChange={(event) => {
            const next = appearances.find(
              (option) => option === event.target.value,
            );
            if (next !== undefined) setAppearance(next);
          }}
          className="min-h-9 rounded-md border border-slate-300 bg-white px-3 text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:focus-visible:outline-blue-400"
        >
          {appearances.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <PreviewCodeShowcase code={code(appearance)}>
        {children(appearance)}
      </PreviewCodeShowcase>
    </div>
  );
}
