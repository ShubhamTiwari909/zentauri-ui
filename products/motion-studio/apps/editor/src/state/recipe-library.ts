import { RecipeSchema, TokenPackSchema, type Recipe, type TokenPack } from "@motion-studio/core";

export type Entry = Recipe | TokenPack;
export const libraryKey = "motion-studio:library:v1";
export const keyOf = (entry: Pick<Entry, "id" | "version">) => entry.id + "@" + entry.version;
export const limit = 256 * 1024;
function validate(data: unknown): Entry {
  const result =
    data && typeof data === "object" && "tokens" in data
      ? TokenPackSchema.safeParse(data)
      : RecipeSchema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0]!;
    throw Error((issue.path.join(".") || "Library entry") + " · " + issue.message);
  }
  if (result.data.id.startsWith("studio/"))
    throw Error("The studio namespace is reserved. Use local/ instead.");
  return result.data;
}
export function importEntry(text: string) {
  if (new Blob([text]).size > limit) throw Error("Limit a recipe or pack to 256 KiB.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw Error("Invalid JSON. Choose one recipe or token pack file.");
  }
  const stack = [{ value: data, depth: 0 }];
  while (stack.length) {
    const { value, depth } = stack.pop()!;
    if (depth > 16) throw Error("Library JSON exceeds 16 levels.");
    if (value && typeof value === "object")
      for (const child of Object.values(value)) stack.push({ value: child, depth: depth + 1 });
  }
  return validate(data);
}
let cloudLibrary: Entry[] = [];
export function readLibrary(): Entry[] {
  if (import.meta.env.VITE_STUDIO_CLOUD === "true") return cloudLibrary;
  const data: unknown = JSON.parse(localStorage.getItem(libraryKey) ?? "[]");
  if (!Array.isArray(data) || data.length > 64) throw Error("Cannot read this library.");
  const entries = data.map(validate);
  if (new Set(entries.map(keyOf)).size !== entries.length)
    throw Error("Duplicate library ID and version.");
  return entries;
}
export function writeEntry(entry: Entry, action: "add" | "replace" | "remove") {
  const previous = readLibrary();
  const key = keyOf(entry);
  const current = previous.find((e) => keyOf(e) === key);
  if (current && action === "add")
    throw Error("Duplicate ID and version. Confirm replacement first.");
  if (current && "tracks" in current !== "tracks" in entry)
    throw Error("A different kind of entry already owns this ID.");
  const next = previous.filter((e) => keyOf(e) !== key);
  if (action !== "remove") next.push(importEntry(JSON.stringify(entry)));
  const encoded = JSON.stringify(next);
  if (next.length > 64 || new Blob([encoded]).size > 1024 * 1024)
    throw Error("Library full. Remove an entry first (64 items, 1 MiB).");
  if (import.meta.env.VITE_STUDIO_CLOUD === "true") cloudLibrary = next;
  else localStorage.setItem(libraryKey, encoded);
  return next;
}
