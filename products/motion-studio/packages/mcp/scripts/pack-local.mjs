import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = fileURLToPath(new URL("../", import.meta.url));
const outputDir = resolve(packageDir, "dist", "release");
const manifest = JSON.parse(await readFile(join(packageDir, "package.json"), "utf8"));
const { name, version, description, license, type, engines, bin, dependencies } = manifest;
const requireFromExporter = createRequire(new URL("../../exporters/package.json", import.meta.url));
const formatterDir = dirname(requireFromExporter.resolve("prettier/package.json"));
const stage = await mkdtemp(join(tmpdir(), "motion-studio-mcp-pack-"));

try {
  await cp(join(packageDir, "dist"), join(stage, "dist"), {
    recursive: true,
    filter: (source) => source !== outputDir,
  });
  await cp(join(packageDir, "README.md"), join(stage, "README.md"));
  await cp(new URL("../../../../../LICENSE", import.meta.url), join(stage, "LICENSE"));
  await cp(join(formatterDir, "LICENSE"), join(stage, "PRETTIER-LICENSE"));

  // The release archive is a CLI, while workspace consumers resolve source imports.
  const releaseManifest = {
    name,
    version,
    private: true,
    description,
    type,
    engines,
    bin,
    license,
    dependencies,
  };
  await writeFile(join(stage, "package.json"), `${JSON.stringify(releaseManifest, null, 2)}\n`);
  await mkdir(outputDir, { recursive: true });

  const result = execFileSync("npm", ["pack", "--json", "--pack-destination", outputDir], {
    cwd: stage,
    encoding: "utf8",
  });
  const [{ filename }] = JSON.parse(result);
  const tarball = join(outputDir, filename);
  const checksum = createHash("sha256").update(await readFile(tarball)).digest("hex");
  await writeFile(`${tarball}.sha256`, `${checksum}  ${filename}\n`);
  console.log(tarball);
} finally {
  await rm(stage, { recursive: true, force: true });
}
