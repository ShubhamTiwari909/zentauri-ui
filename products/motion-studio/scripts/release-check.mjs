// Runs before `changeset publish` in the release workflow (ADR 0018). The packages stay private
// until the name and trademark check is done (PRODUCT.md); while they are, nothing is published
// and this only says so. Once they are public, it stops a release that is missing what npm,
// provenance or the licence need.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const PACKAGES = ["core", "engines", "exporters"];

const manifests = PACKAGES.map((name) => {
  const dir = join("packages", name);
  return { name, dir, pkg: JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) };
});

const privateOnes = manifests.filter(({ pkg }) => pkg.private);
if (privateOnes.length === manifests.length) {
  console.log(
    "The packages are private until the name and trademark check is done (PRODUCT.md), so nothing is published. See ADR 0018 for the steps to make them public.",
  );
  process.exit(0);
}

const problems = [];
if (privateOnes.length > 0) {
  problems.push(
    `The packages release together, but ${privateOnes.map(({ pkg }) => pkg.name).join(" and ")} ${privateOnes.length === 1 ? "is" : "are"} still private.`,
  );
}
for (const { dir, pkg } of manifests) {
  const where = pkg.name;
  if (!existsSync(join(dir, "LICENSE"))) problems.push(`${where}: add a LICENSE file.`);
  if (!existsSync(join(dir, "README.md"))) problems.push(`${where}: add a README.md.`);
  if (!pkg.repository?.url || !pkg.repository?.directory) {
    problems.push(
      `${where}: set "repository" with "url" and "directory"; npm provenance checks it against the repository that publishes.`,
    );
  }
  if (pkg.version === "0.0.0") {
    problems.push(`${where}: still 0.0.0. Merge the "Version packages" pull request first.`);
  }
  for (const file of ["dist/index.js", "dist/index.d.ts"]) {
    if (!existsSync(join(dir, file)))
      problems.push(`${where}: ${file} is missing; run pnpm build.`);
  }
}

if (problems.length > 0) {
  console.error(`Not ready to publish:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log("Ready to publish.");
