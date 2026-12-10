/** "Hero entrance" → "hero-entrance". */
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "animation";

/** "Hero entrance" → "HeroEntrance"; a name starting with a digit gets an "Animation" prefix. */
export function componentName(name: string): string {
  const words = name.match(/[A-Za-z0-9]+/g) ?? [];
  const pascal = words.map((word) => word[0]!.toUpperCase() + word.slice(1)).join("");
  if (!pascal) return "Animation";
  return /^[0-9]/.test(pascal) ? `Animation${pascal}` : pascal;
}

export const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/**
 * JSX text: plain when safe, otherwise a string expression. Whitespace that shows under
 * white-space: pre-wrap needs the expression too: JSX folds a newline into a space, and
 * formatters collapse runs of spaces and trim the ends.
 */
export const jsxText = (text: string) =>
  /[{}<>&\n\t]| {2}|^\s|\s$/.test(text) ? `{${JSON.stringify(text)}}` : text;

/**
 * Text content in HTML: escaped, with every piece of whitespace a formatter could change written
 * as an entity: line breaks as &#10;, tabs as &#9;, and every space but the first of a run (and
 * any at either end) as &#32;. White-space: pre-wrap then shows them exactly as typed.
 */
export const htmlText = (text: string) =>
  escapeHtml(text)
    .replaceAll("\n", "&#10;")
    .replaceAll("\t", "&#9;")
    .replace(/ {2,}/g, (run) => ` ${"&#32;".repeat(run.length - 1)}`)
    .replace(/^ /, "&#32;")
    .replace(/ $/, "&#32;");

/** A JS literal for a keyframe value. */
export const literal = (value: number | string) =>
  typeof value === "string" ? JSON.stringify(value) : String(value);

/** An object key as written in code: bare when it's an identifier, quoted otherwise ("--ms-draw"). */
export const objectKey = (key: string) =>
  /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
