"use client";

import SyntaxHighlighter from "react-syntax-highlighter";
import { nightOwl } from "react-syntax-highlighter/dist/esm/styles/hljs";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { useClipboard } from "@zentauri-ui/zentauri-components/hooks/useClipboard";

type CodeHighlightProps = {
  title: string;
  description: string;
  codeString: string;
  language: string;
};

export function CodeHighlight({
  title,
  description,
  codeString,
  language,
}: CodeHighlightProps) {
  const { copy, copied, error } = useClipboard();

  return (
    <article className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 basis-40">
          <h3 className="font-semibold wrap-anywhere">{title}</h3>
          <p className="mt-1 text-sm opacity-85">{description}</p>
        </div>
        <Button
          appearance="outline"
          size="sm"
          type="button"
          className="min-h-10"
          aria-label={copied ? `Copied ${title}` : `Copy ${title}`}
          onClick={() => void copy(codeString)}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <p role="status" className={error ? "text-sm" : "sr-only"}>
        {error ? "Could not copy code." : copied ? "Code copied." : ""}
      </p>
      <SyntaxHighlighter
        customStyle={{ margin: 0, padding: "1rem", borderRadius: "0.5rem" }}
        language={language}
        style={nightOwl}
        wrapLongLines
      >
        {codeString}
      </SyntaxHighlighter>
    </article>
  );
}
