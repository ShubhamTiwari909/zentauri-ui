import { getSchema } from "@tiptap/core";
import { InlineMath, BlockMath } from "@tiptap/extension-mathematics";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { highlighter, mathOptions } from "./technical-content";
import { appearanceMark, validAppearance } from "./text-appearance";
import Link from "@tiptap/extension-link";
import type { Schema } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";

export function isRichTextLink(href: unknown): href is string {
  return (
    typeof href === "string" &&
    !/[\s\\\p{Cc}]/u.test(href) &&
    /^(?:https?:\/\/[^/?#]+|(?:mailto|tel):[^?#]+|\/(?!\/)|[?#])/i.test(href)
  );
}

export const headingLevels = [1, 2, 3, 4, 5, 6] as const;

export const richTextExtensions = [
  StarterKit.configure({
    heading: { levels: [...headingLevels] },
    link: false,
    codeBlock: false,
  }),
  appearanceMark("fontSize"),
  appearanceMark("textColor"),
  InlineMath.configure({ katexOptions: mathOptions }),
  BlockMath.configure({ katexOptions: { ...mathOptions, displayMode: true } }),
  CodeBlockLowlight.configure({ lowlight: highlighter }),
  Link.extend({
    addAttributes() {
      return {
        href: { default: null },
      };
    },
  }).configure({
    openOnClick: false,
    defaultProtocol: "https",
    HTMLAttributes: { target: null, rel: null, class: null },
    isAllowedUri: (href, { defaultValidate }) =>
      defaultValidate(href) && isRichTextLink(href),
  }),
];

let schema: Schema | undefined;

function richTextSchema() {
  return (schema ??= getSchema(richTextExtensions));
}

export const richTextVersion = 1;

export function readRichTextDocument(input: unknown) {
  if (
    typeof input !== "object" ||
    input === null ||
    !("version" in input) ||
    input.version !== richTextVersion ||
    !("document" in input)
  ) {
    return null;
  }

  try {
    const schema = richTextSchema();
    const doc = schema.nodeFromJSON(input.document);
    if (doc.type !== schema.topNodeType) return null;
    doc.check();

    let valid = true;
    doc.descendants((node) => {
      const { language, level, start, type } = node.attrs;
      if (
        ((node.type.name === "inlineMath" || node.type.name === "blockMath") &&
          (typeof node.attrs.latex !== "string" || !node.attrs.latex.trim())) ||
        (node.type.name === "heading" && !headingLevels.includes(level)) ||
        (node.type.name === "codeBlock" &&
          language != null &&
          typeof language !== "string") ||
        (node.type.name === "orderedList" &&
          (!Number.isSafeInteger(start) ||
            (type != null && typeof type !== "string")))
      ) {
        valid = false;
      }

      for (const mark of node.marks) {
        const name = mark.type.name;
        if (
          (name === "fontSize" || name === "textColor") &&
          !validAppearance(name, mark.attrs.value)
        )
          valid = false;
        if (name !== "link") continue;
        if (!isRichTextLink(mark.attrs.href)) {
          valid = false;
        }
      }
    });

    return valid ? doc : null;
  } catch {
    return null;
  }
}
