import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import {
  chmod,
  lstat,
  link,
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
import {
  MANIFEST,
  artifactDigest,
  type Manifest,
  type ExportBundle,
} from "@motion-studio/exporters";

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
  return (await readDocument(path)).doc;
}

const digest = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
export async function readDocument(path: string): Promise<{ doc: unknown; fileDigest: string }> {
  const info = await fileInfo(path);
  if (info && info.size > 32 * 1024 * 1024)
    throw new FileError("Project exceeds the 32 MiB read limit.");
  if (!info?.isFile()) throw new FileError(`${path} is not a regular file.`);
  let text: Buffer;
  try {
    text = await readFile(path);
  } catch (error) {
    throw new FileError(`Couldn't read ${path}: ${(error as Error).message}`);
  }
  try {
    return { doc: JSON.parse(text.toString("utf8")), fileDigest: digest(text) };
  } catch (error) {
    throw new FileError(`${path} isn't JSON: ${(error as Error).message}`);
  }
}

/** Create new files exclusively, and replace existing files without following the final link. */
async function writeText(path: string, text: string, overwrite: boolean, expectedDigest?: string) {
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
    if (
      expectedDigest &&
      (!info || info.size > 32 * 1024 * 1024 || digest(await readFile(path)) !== expectedDigest)
    )
      throw new FileError(
        "FILE_CHANGED: This file changed on disk. Save to a new path or reopen and compare it.",
      );
    await rename(file, path);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

/** Write a project exactly as the editor saves one: two-space JSON and a final newline. */
export async function writeProjectFile(
  path: string,
  project: Project,
  { overwrite, expectedDigest }: { overwrite: boolean; expectedDigest?: string | undefined },
): Promise<string> {
  const text = JSON.stringify(project, null, 2) + "\n";
  await writeText(path, text, overwrite, expectedDigest);
  return digest(text);
}

/** Integration updates may replace only the exact bytes recorded at the last delivery. */
async function ownership(cwd: string, dir: string, bundle: ExportBundle) {
  const incoming = bundle.files.some((file) => file.path === MANIFEST);
  const manifestPath = await resolvePath(cwd, join(dir, MANIFEST));
  const info = await fileInfo(manifestPath);
  if (!info) return incoming ? new Map<string, string>() : undefined;
  if (!incoming)
    throw new FileError(
      "This folder contains a managed integration. Export standalone files elsewhere.",
    );
  if (!info.isFile() || info.size > 1024 * 1024)
    throw new FileError("Invalid integration manifest.");
  const data = await readFile(manifestPath);
  try {
    const previous = JSON.parse(data.toString("utf8")) as Manifest;
    const { artifactDigest: expected, ...metadata } = previous;
    if (
      previous.version !== 1 ||
      data.toString("utf8") !== JSON.stringify(previous, null, 2) + "\n" ||
      !Array.isArray(previous.files) ||
      (await artifactDigest(metadata)) !== expected
    )
      throw Error();
    const hashes = new Map(previous.files.map((f) => [f.path, f.sha256]));
    if (hashes.size !== previous.files.length) throw Error();
    hashes.set(MANIFEST, digest(data));
    return hashes;
  } catch {
    throw new FileError("The integration manifest changed. Choose a new folder.");
  }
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
  const owned = await ownership(cwd, dir, bundle);
  const entries = [
    ...bundle.files.map(({ path, contents }) => ({ path, data: Buffer.from(contents) })),
    ...(bundle.imageAssets?.files ?? []).map(({ path, bytes }) => ({ path, data: bytes })),
  ];
  async function checkOwner(dest: string, path: string) {
    if (!owned) return;
    const expected = owned.get(path);
    if (expected) {
      const hash = createHash("sha256");
      for await (const bytes of createReadStream(dest)) hash.update(bytes);
      if (hash.digest("hex") === expected) return;
    }
    throw new FileError("Unowned or locally edited file: " + path + ". Save to a fresh folder.");
  }
  for (const { path } of entries) {
    if (
      isAbsolute(path) ||
      !withinPath(relative(dir, resolve(dir, path))) ||
      resolve(dir, path) === dir
    )
      throw new FileError(`Refusing to write outside ${dir}.`);
    const dest = await resolvePath(cwd, join(dir, path));
    const existing = await fileInfo(dest);
    if (existing) {
      if (!overwrite || !existing.isFile()) throw new FileError("Cannot replace " + dest + ".");
      await checkOwner(dest, path);
    }
  }
  // A new output can be published in one rename. Existing folders need per-file
  // rollback because unrelated files must remain in place.
  const parent = info ? dir : dirname(dir);
  await mkdir(parent, { recursive: true });
  const staging = await mkdtemp(join(parent, ".motion-studio-"));
  const next = join(staging, "next");
  const changes: { dest: string; backup?: string; source: string; published: boolean }[] = [];
  let retain = false;
  try {
    for (const { path, data } of entries) {
      const file = join(next, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, data, { flag: "wx" });
      if ((await lstat(file)).size !== data.byteLength)
        throw new FileError(`Incomplete file: ${path}`);
    }
    if (!info) {
      if (await fileInfo(dir))
        throw new FileError("Output directory appeared during export. Choose a fresh folder.");
      await rename(next, dir);
    } else {
      for (const { path } of entries) {
        const dest = await resolvePath(cwd, join(dir, path));
        await mkdir(dirname(dest), { recursive: true });
        const existing = await fileInfo(dest);
        if (existing && (!overwrite || !existing.isFile()))
          throw new FileError(`Cannot replace ${dest}.`);
        const backup = join(staging, "previous", path);
        const source = join(next, path);
        if (existing) {
          await mkdir(dirname(backup), { recursive: true });
          await chmod(source, existing.mode & 0o777);
          await checkOwner(dest, path);
          await rename(dest, backup);
        }
        const change = { dest, source, ...(existing && { backup }), published: false };
        changes.push(change);
        // Exclusive publication also catches a competing writer after the check.
        await link(source, dest);
        change.published = true;
      }
    }
    return entries.map(({ path }) => join(dir, path));
  } catch (error) {
    for (const { dest, source, backup, published } of changes.reverse()) {
      try {
        if (published) {
          const current = await fileInfo(dest);
          const staged = await lstat(source);
          // Never remove a replacement published by another writer.
          if (current && current.ino === staged.ino && current.dev === staged.dev) await rm(dest);
        }
        if (backup) await link(backup, dest);
      } catch {
        retain = true;
      }
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new FileError(
      `Export failed: ${reason}` + (retain ? ` Recover previous files from ${staging}.` : ""),
    );
  } finally {
    if (!retain) await rm(staging, { recursive: true, force: true });
  }
}
