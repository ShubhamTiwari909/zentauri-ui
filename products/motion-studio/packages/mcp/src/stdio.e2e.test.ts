import { mkdir, mkdtemp, readdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { build } from "tsdown";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * End to end: build the server as it ships (tsdown, this package's config), start it with
 * Node over stdio as an MCP client would, and make, validate, save and export a project.
 */

const PACKAGE = join(dirname(fileURLToPath(import.meta.url)), "..");
let buildDir: string;
let workDir: string;
let client: Client;

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = (await client.callTool({ name, arguments: args })) as CallToolResult;
  const text = result.content.map((part) => (part.type === "text" ? part.text : "")).join("");
  if (result.isError) throw new Error(`${name} failed: ${text}`);
  return JSON.parse(text) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
}

beforeAll(async () => {
  // Inside the package, so the bundle finds this package's dependencies as dist/ would.
  await mkdir(join(PACKAGE, "node_modules/.cache"), { recursive: true });
  buildDir = await mkdtemp(join(PACKAGE, "node_modules/.cache/mcp-e2e-"));
  // The real path: the server reports paths from its working directory (macOS links /var).
  workDir = await realpath(await mkdtemp(join(tmpdir(), "motion-studio-mcp-e2e-")));
  await build({ cwd: PACKAGE, outDir: buildDir, logLevel: "silent" });

  client = new Client({ name: "e2e", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      // Started elsewhere, as Claude Desktop starts servers, with --dir naming the folder.
      args: [join(buildDir, "cli.js"), "--dir", workDir],
      cwd: tmpdir(),
      stderr: "ignore",
      ...(process.env.MOTION_STUDIO_INSPECT === "1" ? { env: { MOTION_STUDIO_INSPECT: "1" } } : {}),
    }),
  );
}, 60_000);

afterAll(async () => {
  await client?.close();
  await rm(buildDir, { recursive: true, force: true });
  await rm(workDir, { recursive: true, force: true });
});

describe("the server over stdio", () => {
  it.runIf(process.env.MOTION_STUDIO_INSPECT === "1")(
    "returns image content from the bundled CLI",
    async () => {
      const { projectId } = await call("get_sample", { id: "hero-entrance", open: true });
      const { revision } = await call("get_project", { projectId, includeRevision: true });
      const result = (await client.callTool({
        name: "render_scene",
        arguments: { version: 1, source: "reference", mode: "frame", projectId, revision },
      })) as CallToolResult;
      expect(result.content[1], JSON.stringify(result.content[0]).slice(0, 400)).toMatchObject({
        type: "image",
        mimeType: "image/png",
      });
      await client.callTool({ name: "close_project", arguments: { projectId } });
    },
    35000,
  );
  it("introduces itself", () => {
    expect(client.getServerVersion()).toMatchObject({ name: "motion-studio" });
    expect(client.getInstructions()).toContain("validate_project");
  });

  it("builds a small project, validates it, saves it and exports it", async () => {
    const { projectId } = await call("create_project", {
      name: "Hello badge",
      width: 640,
      height: 360,
    });

    await call("add_element", {
      projectId,
      element: {
        id: "badge",
        name: "Badge",
        type: "group",
        frame: { x: 220, y: 130, width: 200, height: 100 },
      },
    });
    await call("add_element", {
      projectId,
      element: {
        id: "badge-bg",
        name: "Badge background",
        type: "rect",
        parentId: "badge",
        frame: { x: 0, y: 0, width: 200, height: 100 },
        style: { backgroundColor: "#7c8cff", borderRadius: 50 },
      },
    });
    await call("add_element", {
      projectId,
      element: {
        id: "badge-label",
        name: "Label",
        type: "text",
        content: "Hello",
        parentId: "badge",
        frame: { x: 0, y: 30, width: 200, height: 40 },
        style: { color: "#ffffff", fontSize: 28, fontWeight: 700, textAlign: "center" },
      },
    });
    await call("add_timeline", {
      projectId,
      timeline: { id: "intro", name: "Intro", trigger: { type: "load" } },
    });
    await call("add_track", {
      projectId,
      timelineId: "intro",
      track: {
        id: "badge-y",
        target: "badge",
        property: "y",
        keyframes: [
          { t: 0, v: 24, ease: { type: "spring", stiffness: 200, damping: 18, mass: 1 } },
          { t: 700, v: 0 },
        ],
      },
    });
    // A mistake, as a model might make one: opacity out of range. Validation names it.
    const mistake = await call("add_track", {
      projectId,
      timelineId: "intro",
      track: {
        id: "badge-opacity",
        target: "badge",
        property: "opacity",
        keyframes: [
          { t: 0, v: 0, ease: "easeOut" },
          { t: 400, v: 100 },
        ],
      },
    });
    expect(mistake.validation.issues).toEqual([
      expect.objectContaining({
        message: '"opacity" value is out of range',
        at: 'timeline "intro" › track "badge-opacity" › keyframes[1] › v',
      }),
    ]);
    await call("set_keyframe", {
      projectId,
      timelineId: "intro",
      trackId: "badge-opacity",
      keyframe: { t: 400, v: 1 },
    });

    const validation = await call("validate_project", { projectId });
    expect(validation).toMatchObject({
      valid: true,
      summary: { elements: 3, loadDurationMs: 700 },
    });

    const saved = await call("save_project_file", { projectId, path: "hello" });
    expect(saved.file).toBe(join(workDir, "hello.motionstudio.json"));
    expect(JSON.parse(await readFile(saved.file, "utf8")).project.name).toBe("Hello badge");

    const exported = await call("export_project", {
      projectId,
      target: "vanilla-css-gsap-js",
      outDir: "export",
    });
    expect(exported.outDir).toBe(join(workDir, "export"));
    expect(exported).toMatchObject({ target: "vanilla-css-gsap-js", buildFree: true, issues: [] });
    const files = await readdir(join(workDir, "export"));
    expect(files).toEqual(expect.arrayContaining(["index.html", "README.md"]));
    const html = await readFile(join(workDir, "export/index.html"), "utf8");
    expect(html).toContain("Hello");
    expect(html).toContain("gsap");
  }, 60_000);
});

it("returns the same export block over stdio before creating any output", async () => {
  const { projectId } = await call("get_sample", { id: "scroll-story", open: true });
  const args = { projectId, target: "vanilla-css-keyframes-js", noScript: true };
  const { analysis } = await call("validate_project", args);
  expect(analysis).toMatchObject({ decision: "block", issues: [{ code: "SCRIPT_REQUIRED" }] });
  const result = await client.callTool({
    name: "export_project",
    arguments: { ...args, outDir: "blocked", overwrite: true },
  });
  expect(result).toMatchObject({ isError: true, structuredContent: { exported: false, analysis } });
  expect(await readdir(workDir)).not.toContain("blocked");
});

it("writes separately requested image bytes and reports their paths", async () => {
  const { projectId } = await call("get_sample", { id: "product-card", open: true });
  const result = await call("export_project", { projectId, images: "separate", outDir: "images" });
  const image = result.imageAssets.files[0];
  const path = join(workDir, "images", image.path);
  expect(result.written).toContain(path);
  expect((await readFile(path)).length).toBe(image.bytes);
});

it("replays a lost commit response, then a fresh session sees the saved timing exactly once", async () => {
  const { projectId } = await call("get_sample", { id: "hero-entrance", open: true });
  const { revision } = await call("get_project", { projectId, includeRevision: true });
  const args = {
    projectId,
    version: 1,
    baseRevision: revision,
    operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
  };
  const { candidateDigest } = await call("apply_operations", { ...args, requestId: "preview" });
  const commit = { ...args, dryRun: false, requestId: "commit", candidateDigest };
  await call("apply_operations", commit);
  expect(await call("apply_operations", commit)).toMatchObject({
    ok: true,
    revision: 1,
    candidateDigest,
  });
  const { file } = await call("save_project_file", { projectId, path: "retimed" });
  const fresh = new Client({ name: "recovery", version: "0.0.0" });
  await fresh.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [join(buildDir, "cli.js"), "--dir", workDir],
      cwd: tmpdir(),
      stderr: "ignore",
    }),
  );
  try {
    const opened = (await fresh.callTool({
      name: "open_project_file",
      arguments: { path: file },
    })) as CallToolResult;
    const part = opened.content[0]!;
    if (part.type !== "text") throw Error("Missing project response");
    expect(JSON.parse(part.text).validation.summary.loadDurationMs).toBe(2400);
  } finally {
    await fresh.close();
  }
});
