/**
 * The examples use exported animations as each export's README says to: files copied as they
 * are, and for the static site, the stage element and import map pasted into its page between
 * `<!-- motion-studio:NAME -->` and `<!-- /motion-studio:NAME -->` markers. The exports come
 * from the exporters' committed snapshots, so they are what the editor exports today.
 *
 *   node examples/sync.mjs           copy every export into its example
 *   node examples/sync.mjs --check   fail if any example has drifted from its export
 *
 * An example's name after the flags limits the run to that example.
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SNAPSHOTS = new URL("../packages/exporters/src/__snapshots__/", import.meta.url);
const EXAMPLES = new URL("./", import.meta.url);

/** Each example: the export it uses, the files it copies, and the page regions it pastes. */
const PLAN = {
  "static-site": {
    from: "hero-entrance/vanilla-css-gsap-js",
    files: { "styles.css": "exported/styles.css", "animation.js": "exported/animation.js" },
    page: {
      file: "index.html",
      regions: { importmap: importMap, "hero-entrance": bodyMarkup },
    },
  },
  "react-app": {
    from: "pricing-card/react-tailwind-motion-ts",
    files: { "src/PricingCard.tsx": "src/exported/PricingCard.tsx" },
  },
  "vue-app": {
    from: "event-ticket/vue-modules-motion-ts",
    files: {
      "src/EventTicket.vue": "src/exported/EventTicket.vue",
      "src/scripts/event-ticket.ts": "src/exported/scripts/event-ticket.ts",
    },
  },
  "svelte-app": {
    from: "product-card/svelte-css-gsap-js",
    files: {
      "src/ProductCard.svelte": "src/exported/ProductCard.svelte",
      "src/scripts/product-card.js": "src/exported/scripts/product-card.js",
    },
  },
  "astro-site": {
    from: "scroll-story/astro-css-gsap-ts",
    files: {
      "src/components/ScrollStory.astro": "src/exported/components/ScrollStory.astro",
      "src/scripts/scroll-story.ts": "src/exported/scripts/scroll-story.ts",
    },
  },
};

/** The import map from an exported page's head. */
function importMap(html) {
  const lines = html.split("\n");
  const start = lines.findIndex((line) => line.includes(`<script type="importmap">`));
  const end = lines.findIndex((line, i) => i > start && line.includes("</script>"));
  if (start < 0 || end < 0) throw new Error("The exported page has no import map.");
  return lines.slice(start, end + 1);
}

/** Everything inside an exported page's body: the element that holds the animation. */
function bodyMarkup(html) {
  const lines = html.split("\n");
  const start = lines.findIndex((line) => line.trim() === "<body>");
  const end = lines.findIndex((line) => line.trim() === "</body>");
  if (start < 0 || end < 0) throw new Error("The exported page has no body.");
  return lines.slice(start + 1, end);
}

/** Re-indent a block of lines to `indent`, keeping its own nesting. */
function reindent(lines, indent) {
  const strip = Math.min(
    ...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length),
  );
  return lines.map((line) => (line.trim() ? indent + line.slice(strip) : ""));
}

/** Replace each marked region of a page with its block from the export. */
function paste(page, exported, regions) {
  let lines = page.split("\n");
  for (const [name, pick] of Object.entries(regions)) {
    const open = lines.findIndex((line) => line.trim() === `<!-- motion-studio:${name} -->`);
    const close = lines.findIndex((line) => line.trim() === `<!-- /motion-studio:${name} -->`);
    if (open < 0 || close < open) throw new Error(`The page has no "${name}" region.`);
    const indent = lines[open].slice(0, lines[open].length - lines[open].trimStart().length);
    lines = [
      ...lines.slice(0, open + 1),
      ...reindent(pick(exported), indent),
      ...lines.slice(close),
    ];
  }
  return lines.join("\n");
}

const args = process.argv.slice(2);
const check = args.includes("--check");
const only = args.filter((arg) => !arg.startsWith("--"));
const names = only.length > 0 ? only : Object.keys(PLAN);
const drifted = [];
const relative = (url) => decodeURIComponent(url.href.slice(EXAMPLES.href.length));

for (const name of names) {
  const plan = PLAN[name];
  if (!plan) throw new Error(`No example called "${name}".`);
  const source = new URL(`${plan.from}/`, SNAPSHOTS);
  const target = new URL(`${name}/`, EXAMPLES);
  const writes = [];
  for (const [from, to] of Object.entries(plan.files)) {
    writes.push([new URL(to, target), await readFile(new URL(from, source), "utf8")]);
  }
  if (plan.page) {
    const page = new URL(plan.page.file, target);
    const exported = await readFile(new URL("index.html", source), "utf8");
    writes.push([page, paste(await readFile(page, "utf8"), exported, plan.page.regions)]);
  }
  for (const [url, contents] of writes) {
    const current = await readFile(url, "utf8").catch(() => null);
    if (current === contents) continue;
    if (check) {
      drifted.push(relative(url));
    } else {
      await mkdir(dirname(fileURLToPath(url)), { recursive: true });
      await writeFile(url, contents);
      console.log(`Updated ${relative(url)}`);
    }
  }
}

if (drifted.length > 0) {
  console.error(
    `These example files differ from the exports they copy:\n${drifted.map((path) => `  ${path}`).join("\n")}\nRun \`node examples/sync.mjs\` and review the change.`,
  );
  process.exit(1);
}
if (check)
  console.log(
    `The ${names.join(", ")} example${names.length > 1 ? "s match their exports" : " matches its export"}.`,
  );
