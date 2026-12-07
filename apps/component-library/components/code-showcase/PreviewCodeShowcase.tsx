"use client";

import { useState } from "react";
import CodeHighlight from "@/components/CodeHighlight";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import type { PreviewCodeShowcaseProps } from "./types";

export default function PreviewCodeShowcase({
  code,
  children,
}: PreviewCodeShowcaseProps) {
  const [showCode, setShowCode] = useState(false);

  return (
    <div className="relative">
      <div
        data-preview-toggle
        className="mb-5 flex flex-wrap items-center gap-4"
      >
        <Button
          appearance="outline"
          size="sm"
          className="h-auto min-h-7 max-w-full wrap-anywhere whitespace-normal py-1.5 md:h-auto md:min-h-9"
          type="button"
          aria-pressed={!showCode}
          onClick={() => setShowCode(false)}
        >
          Show output
        </Button>
        <Button
          appearance="outline"
          size="sm"
          className="h-auto min-h-7 max-w-full wrap-anywhere whitespace-normal py-1.5 md:h-auto md:min-h-9"
          type="button"
          aria-pressed={showCode}
          onClick={() => setShowCode(true)}
        >
          Show code
        </Button>
      </div>
      <hr className="my-5 border-[color:var(--preview-divider-color,var(--color-slate-900))] dark:border-white/10" />
      {showCode ? (
        <div className="relative text-xs md:text-base">
          <CodeHighlight codeString={code} />
        </div>
      ) : (
        <>
          <div className="min-h-px">{children}</div>
          <pre
            hidden
            data-preview-source
            className="mt-4 overflow-x-auto rounded-lg border border-site-dark-line bg-site-dark p-4 text-sm text-site-dark-ink"
          >
            <code>{code}</code>
          </pre>
        </>
      )}
    </div>
  );
}
