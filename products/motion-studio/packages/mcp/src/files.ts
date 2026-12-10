import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { BRAND, type Project } from "@motion-studio/core";
import type { ExportBundle } from "@motion-studio/exporters";

/** Reading and writing project files and exports. Relative paths resolve against `cwd`. */

export class FileError extends Error {
  override name = "FileError";
}

export const resolvePath = (cwd: string, path: string) =>
  isAbsolute(path) ? path : resolve(cwd, path);

/** Give a project path the editor's extension when it has no .json one. */
export function projectPath(cwd: string, path: string): string {
  const absolute = resolvePath(cwd, path);
  return absolute.endsWith(".json") ? absolute : `${absolute}${BRAND.projectFileExtension}`;
}

const exists = (path: string) =>
  stat(path).then(
    () => true,
    () => false,
  );

/** Read a project file as JSON. Validation is the caller's: an invalid file still opens. */
export async function readProjectFile(path: string): Promise<unknown> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    throw new FileError(`Couldn't read ${path}: ${(error as Error).message}`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new FileError(`${path} isn't JSON: ${(error as Error).message}`);
  }
}

/** Write a project exactly as the editor saves one: two-space JSON and a final newline. */
export async function writeProjectFile(
  path: string,
  project: Project,
  { overwrite }: { overwrite: boolean },
): Promise<void> {
  if (!overwrite && (await exists(path))) {
    throw new FileError(`${path} already exists. Pass overwrite: true to replace it.`);
  }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(project, null, 2)}\n`);
}

/** Write an export's files under `dir`, refusing a folder that already has files in it. */
export async function writeBundle(
  dir: string,
  bundle: ExportBundle,
  { overwrite }: { overwrite: boolean },
): Promise<string[]> {
  if (!overwrite && (await exists(dir)) && (await readdir(dir)).length > 0) {
    throw new FileError(`${dir} isn't empty. Pass overwrite: true to write into it anyway.`);
  }
  const written: string[] = [];
  for (const file of bundle.files) {
    const path = join(dir, file.path);
    if (relative(dir, path).startsWith(".."))
      throw new FileError(`Refusing to write outside ${dir}.`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, file.contents);
    written.push(path);
  }
  return written;
}
