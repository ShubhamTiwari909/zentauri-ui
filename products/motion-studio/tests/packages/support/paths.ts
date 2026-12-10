import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The packages published to npm. Fixtures, the editor and the docs stay private. */
export const PACKAGES = ["core", "engines", "exporters"] as const;
export type PackageName = (typeof PACKAGES)[number];

export const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

export type Installed = {
  /** Scratch folder holding the tarballs and the consumer project. */
  root: string;
  /** A fresh npm project with the three tarballs installed. */
  consumer: string;
  tarballs: Record<PackageName, string>;
};

/** Import a module as the consumer project resolves it: the installed build, never src/. */
export async function importInstalled<T>(installed: Installed, specifier: string): Promise<T> {
  const require = createRequire(join(installed.consumer, "package.json"));
  return (await import(pathToFileURL(require.resolve(specifier)).href)) as T;
}

/** The installed copy of a package's folder. */
export const installedDir = (installed: Installed, name: PackageName) =>
  join(installed.consumer, "node_modules/@motion-studio", name);
