import type { JSONContent } from "@tiptap/core";
import { codeSpec, equationHTML } from "./technical-content";
import {
  domOutputSpecToHTMLString,
  renderToHTMLString,
} from "@tiptap/static-renderer/pm/html-string";
import {
  readRichTextDocument,
  richTextExtensions,
  richTextVersion,
} from "./schema";

export { richTextVersion } from "./schema";

export type RichTextValue = {
  version: typeof richTextVersion;
  document: JSONContent & { type: "doc" };
};

export function createRichTextValue(): RichTextValue {
  return {
    version: richTextVersion,
    document: { type: "doc", content: [{ type: "paragraph" }] },
  };
}

/** Validate and normalize an API payload. Returns null for malformed or unsupported documents. */
export function parseRichTextValue(input: unknown): RichTextValue | null {
  const doc = readRichTextDocument(input);
  return doc ? { version: richTextVersion, document: doc.toJSON() } : null;
}

/** Extract text for indexing or a short preview. Returns null for invalid input. */
export function getRichTextText(input: unknown): string | null {
  const doc = readRichTextDocument(input);
  return (
    doc?.textBetween(0, doc.content.size, "\n", (node) =>
      node.type.name === "inlineMath" || node.type.name === "blockMath"
        ? node.attrs.latex
        : "\n",
    ) ?? null
  );
}

/** Render a validated document as HTML. Returns null for invalid input. */
export function getRichTextHTML(input: unknown): string | null {
  const doc = readRichTextDocument(input);
  return doc
    ? renderToHTMLString({
        content: doc,
        extensions: richTextExtensions,
        options: {
          nodeMapping: {
            inlineMath: ({ node }) => equationHTML(node),
            blockMath: ({ node }) => `<div>${equationHTML(node)}</div>`,
            codeBlock: ({ node }) =>
              domOutputSpecToHTMLString(codeSpec(node))(),
          },
        },
      })
    : null;
}
