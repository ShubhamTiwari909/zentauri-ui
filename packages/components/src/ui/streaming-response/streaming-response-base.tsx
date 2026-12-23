"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import {
  SourceCitation,
  SourceCitationList,
  type SourceCitationItem,
} from "../source-citation";
import {
  streamingResponseVariants,
  streamingResponseCodeVariants,
} from "./variants";
import type { StreamingResponseProps } from "./types";

function usableLink(href: string) {
  if (!href || /\s/.test(href)) return false;
  if (href.startsWith("#")) return true;
  if (href.startsWith("/"))
    return !href.startsWith("//") && !href.startsWith("/\\");
  if (!/^https?:\/\//i.test(href)) return false;
  try {
    return Boolean(new URL(href).hostname);
  } catch {
    return false;
  }
}

// Match only complete inline tokens. React escapes all other model output.
function richContent(
  text: string,
  sources: readonly SourceCitationItem[],
  sourcesLabel?: string,
) {
  const available = new Map(
    sources
      .filter((source) => usableLink(source.href))
      .map((source) => [source.id, source]),
  );
  const cited = new Map<
    string,
    { source: SourceCitationItem; number: number }
  >();
  function inline(line: string) {
    return line
      .split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|\[\[[\w.-]+\]\])/g)
      .map((part, i) => {
        if (i % 2 === 0) return part;
        if (part.startsWith("`"))
          return (
            <code key={i} className={streamingResponseCodeVariants()}>
              {part.slice(1, -1)}
            </code>
          );
        if (part.startsWith("**"))
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        const source = available.get(part.slice(2, -2));
        if (!source) return part;
        const citation = cited.get(source.id) ?? {
          source,
          number: cited.size + 1,
        };
        cited.set(source.id, citation);
        return <SourceCitation key={i} {...citation} />;
      });
  }
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let cursor = 0;
  while (cursor < lines.length) {
    const start = cursor;
    const line = lines[cursor++]!;
    if (!line.trim()) continue;
    if (line.startsWith("```")) {
      const end = lines.indexOf("```", cursor);
      if (end === -1) {
        blocks.push(
          <p key={start} className="whitespace-pre-wrap">
            {lines.slice(start).join("\n")}
          </p>,
        );
        break;
      }
      blocks.push(
        <pre
          key={start}
          className={cn(streamingResponseCodeVariants({ block: true }))}
        >
          <code>{lines.slice(cursor, end).join("\n")}</code>
        </pre>,
      );
      cursor = end + 1;
    } else if (line.startsWith("- ")) {
      while (lines[cursor]?.startsWith("- ")) cursor++;
      blocks.push(
        <ul key={start} className="list-disc ps-5">
          {lines.slice(start, cursor).map((item, index) => (
            <li key={index}>{inline(item.slice(2))}</li>
          ))}
        </ul>,
      );
    } else {
      while (
        lines[cursor]?.trim() &&
        !lines[cursor]!.startsWith("- ") &&
        !lines[cursor]!.startsWith("```")
      )
        cursor++;
      blocks.push(
        <p key={start} className="whitespace-pre-wrap">
          {inline(lines.slice(start, cursor).join("\n"))}
        </p>,
      );
    }
  }
  return (
    <>
      {blocks}
      <SourceCitationList
        label={sourcesLabel}
        sources={Array.from(cited.values(), (entry) => entry.source)}
      />
    </>
  );
}

export function StreamingResponseBase({
  text,
  format = "rich",
  streaming = false,
  sources = [],
  sourcesLabel,
  className,
  ...props
}: StreamingResponseProps) {
  return (
    <div
      data-slot="streaming-response"
      aria-busy={streaming}
      aria-live={streaming ? "off" : "polite"}
      className={cn(streamingResponseVariants(), className)}
      {...props}
    >
      {format === "plain" ? (
        <div className="whitespace-pre-wrap">{text}</div>
      ) : (
        richContent(text, sources, sourcesLabel)
      )}
    </div>
  );
}
