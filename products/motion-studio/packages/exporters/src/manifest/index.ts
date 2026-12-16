import { canonicalJson, isHidden, ProjectSchema, type Project } from "@motion-studio/core";
import { prepareExport, type ExportConstraints } from "../analysis";
import { bindingFiles, type MotionSlot } from "../bindings";
import { formatBundle } from "../format";
import { exportProject } from "../index";
import { projectLayout } from "../targets";
import { targetId, type ExportBundle, type ExportOptions } from "../types";
import { VERSIONS } from "../versions";

export const MANIFEST = "motion-manifest.json";
export type IntegrationMode = "binding" | "component";
export type Manifest = {
  version: 1;
  mode: IntegrationMode;
  projectDigest: string;
  artifactDigest: string;
  targetId: string;
  entry: string;
  slots: MotionSlot[];
  files: { path: string; role: string; sha256: string }[];
  css: string[];
  assets: string[];
  install: string[];
  omittedIds: string[];
  instructions: string;
  cleanup: string;
  assumptions: string[];
};
export type Delivery = ExportBundle & { manifest: Manifest };
async function sha256(input: string | Uint8Array<ArrayBuffer>) {
  const data = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const bytes = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function artifactDigest(manifest: Omit<Manifest, "artifactDigest">) {
  return sha256(canonicalJson(manifest));
}

/** Hash only formatted, deliverable bytes. The manifest does not include itself. */
export async function createDelivery(
  input: Project,
  options: ExportOptions,
  mode: IntegrationMode,
  policy: ExportConstraints & { acceptApproximation?: boolean } = {},
): Promise<Delivery> {
  const source = ProjectSchema.parse(input);
  // Hidden-layer filtering may bake path motion into X/Y. It is still outside binding scope.
  if (
    mode === "binding" &&
    source.timelines.some((t) =>
      t.tracks.some((track) => track.property === "along" && !isHidden(source, track.target)),
    )
  )
    throw Error("Path following requires standalone export.");
  const { project, leftOut, target, report, compatibility } = prepareExport(
    source,
    options,
    policy,
  );
  if (report.decision === "block" || (report.decision === "review" && !policy.acceptApproximation))
    throw Error(report.issues.map((issue) => issue.message).join(" "));
  const react = options.framework === "react";
  const id = targetId(options);
  let bundle: ExportBundle;
  let slots: MotionSlot[] = [];
  let instructions: string, cleanup: string;
  const assumptions: string[] = [];
  const buttons = project.elements.some((el) => el.behavior);
  if (buttons)
    assumptions.push(
      "Behaviors require native buttons with one block child marked data-ms-visual and free transform and translate. Keep native activation. Arrow keys and drag presets emit ms-swipe. Touch, coarse pointers and reduced motion disable travel.",
    );
  if (mode === "binding") {
    if (options.images === "separate")
      throw Error("Bindings use host assets. Choose embedded images or component mode.");
    const binding = bindingFiles(project, id);
    slots = binding.slots;
    bundle = {
      name: "motion-binding-" + id,
      options,
      main: binding.main,
      files: binding.files,
      install: react ? ["react@" + VERSIONS.react.replace(/^\^/, "")] : [],
      issues: compatibility,
      leftOut,
      buildFree: !react,
    };
    instructions = react
      ? "Call useMotion with stable element refs keyed by slot in a client component. Remount when replacing nodes."
      : "Import attachMotion from ./attach-motion.js and pass a map of slot names to connected elements.";
    cleanup = react
      ? "Unmount the component to cancel its animations."
      : "Call handle.destroy() on unmount.";
    assumptions.push(
      (buttons ? "Load timelines and native behaviors. " : "Load only. ") +
        "Each slot needs its own visible wrapper with positive bounds. Keep layout, assets and content in the host.",
      "Use neutral transforms and opacity on animated properties. X and Y are additive CSS pixel offsets. Reduced motion displays the final keys.",
    );
  } else {
    if (mode !== "component" || (!react && options.framework !== "vanilla"))
      throw Error("Component mode requires Vanilla or React.");
    const standalone = exportProject(source, options, policy);
    const layout = projectLayout(project, target, standalone.name);
    const paths = new Set(layout.copy);
    const files = standalone.files.filter((file) => paths.has(file.path));
    if (layout.copyMarkup) {
      const page = standalone.files.find((file) => file.path === "index.html")!.contents;
      const body = page.split("<body>")[1]?.split("</body>")[0];
      if (!body) throw Error("Missing component markup.");
      const map = page.match(/<script type="importmap">[^]*?<\/script>/)?.[0];
      files.push({
        path: "motion-fragment.html",
        language: "html",
        contents: (map ?? "") + "\n" + body.trim(),
      });
      if (map)
        assumptions.push(
          "The import map uses jsDelivr. Bundle those dependencies locally for offline use.",
        );
    }
    bundle = { ...standalone, name: standalone.name + "-component", files };
    instructions = react
      ? "Import the entry into a React app and render the component."
      : "Insert motion-fragment.html once. Load the listed CSS and import the script entry after the markup.";
    cleanup = react
      ? "Unmount the component."
      : layout.main.endsWith(".css")
        ? "Remove the markup."
        : "Call the module's destroy() before removing the markup.";
    if (options.styling === "tailwind")
      assumptions.push("Use Tailwind v4 and scan the copied files.");
    if (standalone.imageAssets?.files.length)
      assumptions.push("Preserve asset paths and serve public/ from the site root when present.");
  }
  const formatted = await formatBundle(bundle);
  const files = await Promise.all([
    ...formatted.files.map(async (f) => ({
      path: f.path,
      role:
        f.language === "css"
          ? "style"
          : f.language === "html"
            ? "markup"
            : f.path.endsWith(".d.ts")
              ? "types"
              : "runtime",
      sha256: await sha256(f.contents),
    })),
    ...(formatted.imageAssets?.files ?? []).map(async (a) => ({
      path: a.path,
      role: "asset",
      sha256: await sha256(a.bytes),
    })),
  ]);
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const metadata: Omit<Manifest, "artifactDigest"> = {
    version: 1,
    mode,
    targetId: id,
    projectDigest: await sha256(canonicalJson(source)),
    entry: formatted.main,
    slots,
    files,
    css: files.filter((f) => f.role === "style").map((f) => f.path),
    assets: files.filter((f) => f.role === "asset").map((f) => f.path),
    install: formatted.install,
    omittedIds: report.omittedIds,
    instructions,
    cleanup,
    assumptions,
  };
  const manifest = { ...metadata, artifactDigest: await artifactDigest(metadata) };
  formatted.files.push({
    path: MANIFEST,
    language: "json",
    contents: JSON.stringify(manifest, null, 2) + "\n",
  });
  return { ...formatted, manifest };
}
