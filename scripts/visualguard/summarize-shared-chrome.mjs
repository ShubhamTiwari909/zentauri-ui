import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

// Advisory only: regions can be grouped or truncated. Never affect the verdict.
const root = process.argv[2];
if (!root)
  throw new Error("Usage: summarize-shared-chrome.mjs <tests-directory>");
const counts = { header: 0, footer: 0, other: 0, unknown: 0 };
function visit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) visit(file);
    if (entry.isFile() && entry.name === "result.json") inspect(dir, file);
  }
}
function inspect(dir, file) {
  let result;
  try {
    result = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    counts.unknown++;
    return;
  }
  if (!result.diff?.diffPixels) return;
  const regions = result.regions;
  if (!Array.isArray(regions) || regions.length === 0) {
    counts.unknown++;
    return;
  }
  const doms = [];
  for (const side of ["production", "staging"]) {
    const name = result.captures?.[side]?.dom;
    if (!name || basename(name) !== name) {
      counts.unknown++;
      return;
    }
    try {
      doms.push(JSON.parse(readFileSync(join(dir, name), "utf8")));
    } catch {
      counts.unknown++;
      return;
    }
  }
  for (const tag of ["footer", "header"]) {
    const boxes = doms.map(
      (dom) => dom.nodes?.find((node) => node.tag === tag)?.box,
    );
    if (boxes.some((box) => !Array.isArray(box) || box.length < 4)) continue;
    const top = Math.min(...boxes.map((box) => box[1])) - 24;
    const bottom = Math.max(...boxes.map((box) => box[1] + box[3])) + 24;
    if (
      regions.every(
        (region) =>
          Number.isFinite(region.box?.y) &&
          Number.isFinite(region.box?.height) &&
          region.box.y >= top &&
          region.box.y + region.box.height <= bottom,
      )
    ) {
      counts[tag]++;
      return;
    }
  }
  counts.other++;
}
try {
  visit(root);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (counts.header || counts.footer) {
  console.log(
    `Shared-chrome hint: ${counts.header} capture(s) have reported regions near the header; ${counts.footer} near the footer. Advisory only: inspect images and DOM; this does not prove the cause or change the verdict.`,
  );
}
