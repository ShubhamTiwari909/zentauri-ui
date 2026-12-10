/**
 * The decision records live in docs/adr, next to the code they describe. This copies them into
 * the site's Decisions section before each build, so they have one source. Each record's
 * "# ADR 0001: Title" heading becomes the page title. The output folder is generated: only
 * files this script writes are removed from it.
 */
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";

const SOURCE = new URL("../../../docs/adr/", import.meta.url);
const TARGET = new URL("../src/content/docs/decisions/", import.meta.url);
const RECORD = /^\d{4}-[a-z0-9-]+\.md$/;

await mkdir(TARGET, { recursive: true });
for (const file of await readdir(TARGET)) {
  if (RECORD.test(file)) await unlink(new URL(file, TARGET));
}

const records = (await readdir(SOURCE)).filter((file) => RECORD.test(file)).sort();
for (const file of records) {
  const text = await readFile(new URL(file, SOURCE), "utf8");
  const heading = text.match(/^# (ADR (\d{4}): (.+))$/m);
  if (!heading) throw new Error(`docs/adr/${file} has no "# ADR 0000: Title" heading`);
  const [line, title, number, name] = heading;
  const body = text.replace(line, "").trimStart();
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    "sidebar:",
    `  label: ${JSON.stringify(`${number} · ${name}`)}`,
    `  order: ${Number(number)}`,
    "editUrl: false",
    "---",
  ].join("\n");
  const source = `> This record is kept in the repository at \`docs/adr/${file}\`.`;
  await writeFile(new URL(file, TARGET), `${frontmatter}\n\n${source}\n\n${body}`);
}
console.log(`Synced ${records.length} decision records.`);
