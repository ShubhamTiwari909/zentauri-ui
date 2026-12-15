import { createHash } from "node:crypto";
import { lstat, readFile, readdir, readlink } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

// Hash the exact copied snapshot, including dirty/untracked files and symlinks.
// Length-prefix each field to avoid ambiguous concatenations.
export async function snapshotKey(root, environment) {
  const hash = createHash("sha256");
  const field = (value) => {
    const data = Buffer.isBuffer(value) ? value : Buffer.from(value);
    hash.update(`${data.length}:`);
    hash.update(data);
  };
  field("zentauri-visualguard-build-v1");
  field(environment);
  async function visit(relative) {
    const dir = join(root, relative);
    for (const name of (await readdir(dir)).sort()) {
      const child = relative ? `${relative}/${name}` : name;
      const absolute = join(root, child);
      const stat = await lstat(absolute);
      field(child);
      field(String(stat.mode));
      if (stat.isSymbolicLink()) {
        field("symlink");
        field(await readlink(absolute));
      } else if (stat.isDirectory()) {
        field("directory");
        await visit(child);
      } else if (stat.isFile()) {
        field("file");
        field(String(stat.mtimeMs));
        field(await readFile(absolute));
      } else {
        throw new Error(`Unsupported snapshot entry: ${child}`);
      }
    }
  }
  await visit("");
  return hash.digest("hex");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const [root, environment] = process.argv.slice(2);
  if (!root || !environment)
    throw new Error("Usage: snapshot-key.mjs <snapshot> <environment>");
  console.log(await snapshotKey(root, environment));
}
