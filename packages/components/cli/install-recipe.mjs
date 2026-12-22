import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, normalize, relative, sep } from "node:path";

function projectPath(path) {
  if (!path || isAbsolute(path) || path.split(sep).includes(".."))
    throw new Error(`Expected a project-relative path, received ${path}`);
  return normalize(path);
}

async function existingFile(root, path) {
  let current = root;
  for (const part of path.split(sep)) {
    current = join(current, part);
    try {
      const stat = await lstat(current);
      if (stat.isSymbolicLink())
        throw new Error(`Refusing symlink: ${current}`);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }
  return readFile(current);
}

function localSource(recipe, aliases) {
  const targets = { ...aliases, charts: aliases.ui + "/charts" };
  return recipe.code.replace(
    /from (["'])@zentauri-ui\/zentauri-components\/([^"']+)\1/g,
    (_, quote, entry) => {
      const [kind, name, ...rest] = entry.split("/");
      const key = kind === "ui" || kind === "hooks" ? name : kind + "/" + name;
      const dependencies =
        kind === "hooks"
          ? recipe.hookDependencies
          : recipe.componentDependencies;
      if (!targets[kind] || !dependencies?.includes(key))
        throw new Error(
          `Cannot vendor ${entry}. Check recipe dependencies and aliases or use package imports.`,
        );
      return "from " + quote + [targets[kind], name, ...rest].join("/") + quote;
    },
  );
}

// Stage dependencies using the same source transforms as ordinary add. Inspect
// the complete plan before touching the consumer's files.
export async function installRecipe({
  name,
  recipe,
  root,
  config,
  dryRun,
  vendor,
  stage,
  walkFiles,
  missing,
}) {
  const files = new Map();
  const paths = config.resolvedPaths;
  projectPath(paths.ui);
  const output = projectPath(
    join(paths.recipes ?? join(dirname(paths.ui), "recipes"), name + ".tsx"),
  );
  if (vendor) {
    for (const path of [
      paths.utils,
      paths.hooks,
      paths.animations ?? "animations",
    ])
      projectPath(path);
    const temp = await mkdtemp(join(tmpdir(), "zentauri-recipe-"));
    try {
      await stage(temp);
      for (const file of await walkFiles(temp))
        files.set(relative(temp, file), await readFile(file));
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
  if (files.has(output)) throw new Error(`Conflicting recipe path: ${output}`);
  files.set(
    output,
    Buffer.from(vendor ? localSource(recipe, config.aliases) : recipe.code),
  );
  if (missing.length)
    console.log("Missing dependencies: pnpm add " + missing.join(" "));
  const conflicts = [];
  const pending = [];
  for (const [path, content] of files) {
    const previous = await existingFile(root, path);
    if (!previous) {
      console.log("Create " + path);
      pending.push([path, content]);
    } else if (
      previous.equals(content) ||
      path === paths.utils ||
      path === "LICENSE.zentauri-ui"
    ) {
      console.log("Keep " + path);
    } else conflicts.push(path);
  }
  if (conflicts.length)
    throw new Error(
      "Refusing to overwrite local changes: " + conflicts.join(", "),
    );
  if (dryRun) return;
  for (const [path, content] of pending) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content, { flag: "wx" });
  }
  console.log(`Recipe ready: ${output}`);
}
