/**
 * Checks internal links and verifies that the deployment CSP covers the inline scripts in dist/.
 * The hash allowlist in vercel.json is reviewed when Starlight changes its emitted scripts.
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { ELEMENT_NODE, parse, walkSync } from "ultrahtml";
import hosting from "../vercel.json" with { type: "json" };

const headers = hosting.headers.find(({ source }) => source === "/(.*)").headers;
const policy = headers.find(({ key }) => key === "Content-Security-Policy").value;
const scriptSources = policy
  .split(";")
  .map((directive) => directive.trim().split(/\s+/))
  .find(([name]) => name === "script-src")
  .slice(1);
const inlineHashes = new Set(scriptSources.filter((source) => source.startsWith("'sha256-")));
const seenHashes = new Set();
const cspIssues = [];

function checkCsp(html, url) {
  // Hash the actual script text in built HTML. Browser parsing normalizes CRLF to LF.
  walkSync(parse(html), (node) => {
    if (node.type !== ELEMENT_NODE || node.children.length === 0) return;
    if (node.name === "style") cspIssues.push(`${url} → unexpected inline stylesheet`);
    if (node.name !== "script" || "src" in node.attributes) return;
    const content = node.children
      .map(({ value }) => value)
      .join("")
      .replace(/\r\n?/g, "\n");
    const digest = `'sha256-${createHash("sha256").update(content).digest("base64")}'`;
    if (!inlineHashes.has(digest)) cspIssues.push(`${url} → review inline script ${digest}`);
    seenHashes.add(digest);
  });
}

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

const decode = (text) => text.replace(/&(?:amp|#38);/g, "&");

const pages = new Map();
for (const file of await htmlFiles(DIST)) {
  const url = `/${relative(DIST, file).split(sep).join("/")}`.replace(/index\.html$/, "");
  const html = await readFile(file, "utf8");
  checkCsp(html, url);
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

for (const hash of inlineHashes) {
  if (!seenHashes.has(hash)) cspIssues.push(`Remove unused script hash ${hash}`);
}
if (cspIssues.length > 0) {
  console.error(
    `Docs CSP mismatch. Review the built markup and update vercel.json:\n${[...new Set(cspIssues)].join("\n")}`,
  );
  process.exit(1);
}
console.log(`Checked ${seenHashes.size} reviewed inline script hashes across ${pages.size} pages.`);
