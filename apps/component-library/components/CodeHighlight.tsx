"use client";
import { Button } from "@zentauri-ui/zentauri-components/ui/buttons";
import { useClipboard } from "@zentauri-ui/zentauri-components/hooks/useClipboard";
import SyntaxHighlighter from "react-syntax-highlighter";
import { nightOwl } from "react-syntax-highlighter/dist/esm/styles/hljs";

type CodeHighlightProps = {
  codeString: string;
  language?: string;
};

const CodeHighlight = ({
  codeString,
  language = "typescript",
}: CodeHighlightProps) => {
  const { copy, copied } = useClipboard();

  return (
    <div className="relative text-xs md:text-sm">
      <SyntaxHighlighter
        customStyle={{ padding: "1.5rem 1.25rem 1.5rem 1rem" }}
        language={language}
        style={nightOwl}
        wrapLongLines={true}
      >
        {codeString}
      </SyntaxHighlighter>
      <Button
        appearance="emerald"
        size="sm"
        type="button"
        className="absolute bottom-2 right-2 md:top-2"
        onClick={() => void copy(codeString)}
      >
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
};

export default CodeHighlight;
