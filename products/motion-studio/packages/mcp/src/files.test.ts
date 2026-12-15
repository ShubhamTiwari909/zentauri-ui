import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
  truncate,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, it, expect } from "vitest";
import { loadProject } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { exportProject } from "@motion-studio/exporters";
import { writeBundle, readProjectFile } from "./files";

let cwd: string;
let dir: string;
beforeEach(async () => {
  cwd = await realpath(await mkdtemp(join(tmpdir(), "studio-publish-")));
  dir = join(cwd, "out");
});
afterEach(async () => {
  await rm(cwd, { recursive: true, force: true });
});
function bundle() {
  const result = loadProject(heroEntrance);
  if (!result.ok) throw result.error;
  return exportProject(result.project);
}
it("rolls back an interrupted overwrite without replacing unrelated files", async () => {
  const output = bundle();
  await mkdir(dir);
  const first = output.files[0]!.path;
  await writeFile(join(dir, first), "original");
  await writeFile(join(dir, "other"), "untouched");
  await mkdir(join(dir, output.files[2]!.path));
  await expect(writeBundle(cwd, dir, output, { overwrite: true })).rejects.toThrow(
    /Cannot replace/,
  );
  expect(await readFile(join(dir, first), "utf8")).toBe("original");
  expect(await readFile(join(dir, "other"), "utf8")).toBe("untouched");
  expect(await readdir(dir)).toHaveLength(3);
});
it("publishes binary assets once when two writers request the same directory", async () => {
  const output = bundle();
  output.imageAssets = {
    kept: [],
    files: [{ path: "assets/photo.png", mimeType: "image/png", bytes: new Uint8Array([1, 2, 3]) }],
  };
  const results = await Promise.allSettled(
    [1, 2].map(() => writeBundle(cwd, dir, output, { overwrite: false })),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(await readFile(join(dir, "assets/photo.png"))).toEqual(Buffer.from([1, 2, 3]));
  expect(await readdir(cwd)).toEqual(["out"]);
});
it("rejects oversized files before parsing", async () => {
  await writeFile(dir, "{}");
  await truncate(dir, 33 * 1024 * 1024);
  await expect(readProjectFile(dir)).rejects.toThrow(/32 MiB/);
});
