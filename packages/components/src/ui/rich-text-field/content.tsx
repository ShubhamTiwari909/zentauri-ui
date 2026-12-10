import { codeSpec, equationHTML } from "./technical-content";
import {
  domOutputSpecToReactElement,
  renderToReactElement,
} from "@tiptap/static-renderer/pm/react";
import { zuiRichTextFieldBody } from "../../design-system/rich-text-field";
import { cn } from "../../lib/utils";
import { readRichTextDocument, richTextExtensions } from "./schema";
import type { RichTextContentProps } from "./types";

export type { RichTextContentProps } from "./types";

export function RichTextContent({
  value,
  fallback = null,
  className,
  ...props
}: RichTextContentProps) {
  const doc = readRichTextDocument(value);
  return (
    <div
      {...props}
      data-slot="rich-text-content"
      className={cn(zuiRichTextFieldBody, className)}
    >
      {doc
        ? renderToReactElement({
            content: doc,
            extensions: richTextExtensions,
            options: {
              nodeMapping: {
                inlineMath: ({ node }) => (
                  <span
                    dangerouslySetInnerHTML={{ __html: equationHTML(node) }}
                  />
                ),
                blockMath: ({ node }) => (
                  <div
                    dangerouslySetInnerHTML={{ __html: equationHTML(node) }}
                  />
                ),
                codeBlock: ({ node }) =>
                  domOutputSpecToReactElement(codeSpec(node))(),
              },
            },
          })
        : fallback}
    </div>
  );
}
