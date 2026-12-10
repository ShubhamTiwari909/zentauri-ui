import type { DOMOutputSpec, Node } from "@tiptap/pm/model";
import { common, createLowlight } from "lowlight";
import katex from "katex";

export const codeLanguages = {
  plaintext: "Plain text",
  javascript: "JavaScript",
  typescript: "TypeScript",
  json: "JSON",
  python: "Python",
  bash: "Bash",
  css: "CSS",
  xml: "HTML / XML",
  sql: "SQL",
  rust: "Rust",
} as const;

export const highlighter = createLowlight();
for (const language of Object.keys(codeLanguages)) {
  const grammar = common[language];
  if (grammar) highlighter.register(language, grammar);
}

export const mathOptions = { trust: false, throwOnError: false, maxSize: 20 };

export function equationHTML(node: Node) {
  return katex.renderToString(node.attrs.latex, {
    ...mathOptions,
    displayMode: node.type.name === "blockMath",
  });
}

type HighlightChild = ReturnType<
  typeof highlighter.highlight
>["children"][number];

function highlightToken(token: HighlightChild): DOMOutputSpec | string {
  if (token.type === "text") return token.value;
  if (token.type !== "element") return "";
  const classes = token.properties.className;
  return [
    "span",
    { class: Array.isArray(classes) ? classes.join(" ") : "" },
    ...token.children.map(highlightToken),
  ];
}

export function codeSpec(node: Node): DOMOutputSpec {
  const language: string | null = node.attrs.language;
  const tokens =
    language && highlighter.registered(language)
      ? highlighter.highlight(language, node.textContent)
      : highlighter.highlightAuto(node.textContent);
  return [
    "pre",
    [
      "code",
      language ? { class: `language-${language}` } : {},
      ...tokens.children.map(highlightToken),
    ],
  ];
}
