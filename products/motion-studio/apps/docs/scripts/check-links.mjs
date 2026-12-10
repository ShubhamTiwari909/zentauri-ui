/**
 * After a build, checks that every link between the site's own pages, and every #anchor they
 * point to, resolves in dist/. Decision records are copied in from docs/adr, so this also catches
 * a guide linking to a record that was renamed.
 */
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));

async function htmlFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return htmlFiles(path);
      return entry.name.endsWith(".html") ? [path] : [];
    }),
  );
  return nested.flat();
}

const decode = (text) => text.replaceAll("&amp;", "&").replaceAll("&#38;", "&");

const pages = new Map();
for (const file of await htmlFiles(DIST)) {
  const url = `/${relative(DIST, file).split(sep).join("/")}`.replace(/index\.html$/, "");
  const html = await readFile(file, "utf8");
  pages.set(url, { html, ids: new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])) });
}

const broken = [];
let checked = 0;
for (const [url, { html }] of pages) {
  for (const [, raw] of html.matchAll(/href="([^"]+)"/g)) {
    const target = new URL(decode(raw), `http://site${url}`);
    if (target.host !== "site") continue;
    checked++;
    const path = decodeURIComponent(target.pathname);
    const last = path.split("/").at(-1);
    if (last && last.includes(".")) {
      if (!existsSync(join(DIST, path))) broken.push(`${url} → ${raw}`);
      continue;
    }
    const page = pages.get(path.endsWith("/") ? path : `${path}/`);
    if (!page) broken.push(`${url} → ${raw}`);
    else if (target.hash && !page.ids.has(decodeURIComponent(target.hash.slice(1)))) {
      broken.push(`${url} → ${raw} (no such heading)`);
    }
  }
}

if (broken.length > 0) {
  console.error(`Broken links:\n${broken.map((line) => `  ${line}`).join("\n")}`);
  process.exit(1);
}
console.log(`Checked ${checked} links across ${pages.size} pages.`);
