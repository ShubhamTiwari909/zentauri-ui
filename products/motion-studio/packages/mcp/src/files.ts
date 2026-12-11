import {
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { BRAND, type Project } from "@motion-studio/core";
import type { ExportBundle } from "@motion-studio/exporters";

/** Reading and writing project files and exports within the operator-selected workspace. */

export class FileError extends Error {
  override name = "FileError";
}

const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";

async function fileInfo(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if (!missing(error)) throw error;
    return undefined;
  }
}

const withinPath = (subpath: string) =>
  subpath !== ".." && !subpath.startsWith(`..${sep}`) && !isAbsolute(subpath);

export async function resolvePath(cwd: string, input: string): Promise<string> {
  // Resolve the workspace itself once per operation (macOS, for example, aliases /var).
  // Symlinks below it are never accepted, for both reads and writes.
  const base = resolve(cwd);
  const root = await realpath(base);
  const requested = resolve(base, input);
  let subpath = relative(base, requested);
  if (isAbsolute(input) && !withinPath(subpath)) subpath = relative(root, requested);
  if (!withinPath(subpath)) throw new FileError(`File access is limited to ${root}.`);
  let current = root;
  for (const segment of subpath.split(sep).filter(Boolean)) {
    current = join(current, segment);
    if ((await fileInfo(current))?.isSymbolicLink()) {
      throw new FileError(`Symbolic links are not allowed in workspace file paths: ${current}.`);
    }
  }
  return current;
}

/** Give a project path the editor's extension when it has no .json one. */
export function projectPath(cwd: string, path: string): Promise<string> {
  return resolvePath(cwd, path.endsWith(".json") ? path : `${path}${BRAND.projectFileExtension}`);
}

/** Read a project file as JSON. Validation is the caller's: an invalid file still opens. */
export async function readProjectFile(path: string): Promise<unknown> {
  const info = await fileInfo(path);
  if (!info?.isFile()) throw new FileError(`${path} is not a regular file.`);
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

/** Create new files exclusively, and replace existing files without following the final link. */
async function writeText(path: string, text: string, overwrite: boolean) {
  await mkdir(dirname(path), { recursive: true });
  if (!overwrite) {
    try {
      await writeFile(path, text, { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      throw new FileError(`${path} already exists. Pass overwrite: true to replace it.`);
    }
    return;
  }

  const temporary = await mkdtemp(join(dirname(path), ".motion-studio-"));
  try {
    const file = join(temporary, "replacement");
    const info = await fileInfo(path);
    if (info && !info.isFile()) throw new FileError(`${path} is not a regular file.`);
    await writeFile(file, text, info ? { mode: info.mode & 0o777 } : undefined);
    await rename(file, path);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

/** Write a project exactly as the editor saves one: two-space JSON and a final newline. */
export async function writeProjectFile(
  path: string,
  project: Project,
  { overwrite }: { overwrite: boolean },
): Promise<void> {
  await writeText(path, `${JSON.stringify(project, null, 2)}\n`, overwrite);
}

/** Write an export's files under `dir`, refusing a folder that already has files in it. */
export async function writeBundle(
  cwd: string,
  dir: string,
  bundle: ExportBundle,
  { overwrite }: { overwrite: boolean },
): Promise<string[]> {
  const info = await fileInfo(dir);
  if (info && !info.isDirectory()) throw new FileError(`${dir} is not a directory.`);
  if (!overwrite && info && (await readdir(dir)).length > 0) {
    throw new FileError(`${dir} isn't empty. Pass overwrite: true to write into it anyway.`);
  }
  // Validate every path before writing so a rejected path leaves the existing export intact.
  const paths = await Promise.all(
    bundle.files.map(({ path }) => {
      if (isAbsolute(path) || !withinPath(relative(dir, resolve(dir, path)))) {
        throw new FileError(`Refusing to write outside ${dir}.`);
      }
      return resolvePath(cwd, resolve(dir, path));
    }),
  );
  for (const [index, path] of paths.entries()) {
    await writeText(path, bundle.files[index]!.contents, overwrite);
  }
  return paths;
}
