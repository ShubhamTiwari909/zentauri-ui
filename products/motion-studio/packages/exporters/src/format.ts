import type { ExportBundle, ExportFile, FileLanguage } from "./types";

const PARSER: Record<Exclude<FileLanguage, "astro" | "vue" | "svelte">, string> = {
  html: "html",
  css: "css",
  js: "babel",
  jsx: "babel",
  ts: "typescript",
  tsx: "typescript",
  json: "json",
  markdown: "markdown",
};

type Format = (source: string, parser: string) => Promise<string>;

const indent = (text: string) =>
  text
    .trimEnd()
    .split("\n")
    .map((line) => (line ? `  ${line}` : line))
    .join("\n");

const dedent = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^ {2}/, ""))
    .join("\n");

/**
 * Prettier has no browser build of its Astro or Svelte plugins, so .astro, .svelte and .vue files
 * are formatted by parts: the frontmatter and each <script> as code (`script` names the parser)
 * and each <style> as CSS. The markup is generated already laid out, so text stays exactly as
 * written. Astro and Svelte indent the blocks' contents; Vue's convention leaves them flush.
 */
async function formatByParts(
  source: string,
  format: Format,
  script: string,
  indentBlocks: boolean,
): Promise<string> {
  let out = source;
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(out);
  if (frontmatter) {
    const body = (await format(frontmatter[1]!, script)).trimEnd();
    out = `---\n${body}\n---\n${out.slice(frontmatter[0].length)}`;
  }
  const blocks = [...out.matchAll(/(<(script|style)[^>]*>)\n([\s\S]*?)\n(<\/\2>)/g)];
  for (const [whole, open, tag, inner, close] of blocks.reverse()) {
    const formatted = await format(dedent(inner!), tag === "script" ? script : "css");
    const at = out.lastIndexOf(whole);
    const body = indentBlocks ? indent(formatted) : formatted.trimEnd();
    out = `${out.slice(0, at)}${open}\n${body}\n${close}${out.slice(at + whole.length)}`;
  }
  return out;
}

/**
 * Format every file with Prettier (default settings, the ones a fresh project gets). Prettier's
 * standalone build and plugins load on first use, so the editor only pays for them on export,
 * and the large TypeScript parser only for TypeScript exports.
 */
export async function formatBundle(bundle: ExportBundle): Promise<ExportBundle> {
  const ts = bundle.options.language === "ts";
  const [{ format: prettier }, ...plugins] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/babel"),
    import("prettier/plugins/estree"),
    import("prettier/plugins/html"),
    import("prettier/plugins/postcss"),
    import("prettier/plugins/markdown"),
    ...(ts ? [import("prettier/plugins/typescript")] : []),
  ]);
  // Text layers use white-space: pre-wrap, so whitespace inside them shows. Prettier's default
  // HTML formatting treats it as insignificant and reflows long paragraphs onto indented lines;
  // strict sensitivity keeps every text exactly as written.
  const format: Format = (source, parser) =>
    prettier(source, {
      parser,
      plugins,
      ...(parser === "html" && { htmlWhitespaceSensitivity: "strict" as const }),
    });
  const files = await Promise.all(
    bundle.files.map(async (file): Promise<ExportFile> => ({
      ...file,
      contents:
        file.language === "astro" || file.language === "vue" || file.language === "svelte"
          ? await formatByParts(
              file.contents,
              format,
              ts ? "typescript" : "babel",
              file.language !== "vue",
            )
          : await format(file.contents, PARSER[file.language]),
    })),
  );
  return { ...bundle, files };
}
