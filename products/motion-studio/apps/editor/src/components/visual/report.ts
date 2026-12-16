import { canonicalJson, ProjectSchema, type Project } from "@motion-studio/core";
import { formatBundle, exportProject, type VisualReport } from "@motion-studio/exporters";
async function hash(input: unknown) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalJson(input)),
  );
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
function validPng(value: unknown, width: number, height: number) {
  if (
    typeof value !== "string" ||
    value.length < 44 ||
    value.length % 4 !== 0 ||
    !/^iVBORw0KGgoAAAANSUhEUg[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    return false;
  const header = atob(value.slice(0, 32));
  const bytes = new DataView(Uint8Array.from(header, (c) => c.charCodeAt(0)).buffer);
  return bytes.getUint32(16) === width && bytes.getUint32(20) === height;
}
// Treat reports as local, untrusted observations. Never load links or execute imported code.
export async function readReport(file: File, project: Project, end: number) {
  if (file.size > 32 * 1024 * 1024) throw Error("Report exceeds 32 MiB.");
  const report = JSON.parse(await file.text()) as VisualReport;
  const original = ProjectSchema.parse(project);
  if (report.version !== 1 || report.digest !== (await hash(original)))
    throw Error("Project mismatch. Render this revision again.");
  if (
    !["reference", "artifact"].includes(report.source) ||
    !["passed", "failed", "incomplete"].includes(report.status) ||
    typeof report.browser !== "string" ||
    typeof report.reduced !== "boolean" ||
    !Number.isSafeInteger(report.revision) ||
    report.scale !== 1 ||
    report.height !== 900 ||
    !Array.isArray(report.frames) ||
    !report.frames.length ||
    report.frames.length > 24
  )
    throw Error("Invalid frame report.");
  if (report.source === "artifact") {
    const bundle = await formatBundle(
      exportProject(original, {
        framework: "vanilla",
        engine: "waapi",
        language: "js",
        styling: "css",
      }),
    );
    if (report.artifactDigest !== (await hash(bundle.files.map((f) => [f.path, f.contents]))))
      throw Error("Export mismatch. Capture the current build again.");
  }
  const seen = new Set<string>();
  for (const f of report.frames) {
    const key = f.width + "/" + f.time;
    if (
      seen.has(key) ||
      !Number.isInteger(f.width) ||
      f.width < 320 ||
      f.width > 1920 ||
      !Number.isFinite(f.time) ||
      f.time < 0 ||
      f.time > end ||
      !validPng(f.png, f.width, 900) ||
      (f.diff !== undefined && !validPng(f.diff, f.width, 900)) ||
      !Array.isArray(f.issues) ||
      f.issues.length > 2048 ||
      f.issues.some(
        (i) =>
          typeof i.message !== "string" ||
          typeof i.elementId !== "string" ||
          typeof i.suggestion !== "string",
      )
    )
      throw Error("Invalid frame or timestamp.");
    seen.add(key);
  }
  return report;
}
