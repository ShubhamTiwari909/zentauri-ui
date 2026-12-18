import { createHash } from "node:crypto";
import { mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as exporters from "@motion-studio/exporters";
import { loadProject, expandRecipe, canonicalJson } from "@motion-studio/core";
import { heroEntrance } from "@motion-studio/fixtures";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer } from "./server";

let dir: string;
let client: Client;

beforeAll(async () => {
  dir = await realpath(await mkdtemp(join(tmpdir(), "motion-studio-mcp-")));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

beforeEach(async () => {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer({ cwd: dir }).connect(serverSide);
  client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(clientSide);
});

/** Call a tool and return its text, parsed as JSON when it is JSON. */
async function call(name: string, args: Record<string, unknown> = {}) {
  const result = (await client.callTool({ name, arguments: args })) as CallToolResult;
  const text = result.content.map((part) => (part.type === "text" ? part.text : "")).join("");
  let value: unknown = text;
  try {
    value = JSON.parse(text);
  } catch {
    // Plain text.
  }
  return { value: value as any, isError: result.isError === true }; // eslint-disable-line @typescript-eslint/no-explicit-any
}

describe("the server", () => {
  it("lists its tools, resources and prompts", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(
      [
        "plan_direction",
        "apply_operations",
        "add_element",
        "add_timeline",
        "add_track",
        "close_project",
        "create_project",
        "export_project",
        "get_project",
        "get_reference",
        "get_sample",
        "inspect_export",
        "list_projects",
        "list_samples",
        "open_project_file",
        "remove_element",
        "remove_keyframe",
        "remove_timeline",
        "remove_track",
        "render_scene",
        "save_project_file",
        "set_keyframe",
        "set_project",
        "update_element",
        "update_timeline",
        "update_track",
        "validate_project",
      ].sort(),
    );
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toEqual(
      expect.arrayContaining([
        "motion-studio://reference",
        "motion-studio://guidance",
        "motion-studio://schema/project.json",
        "motion-studio://samples/tour-easing",
        "motion-studio://samples/hero-entrance",
      ]),
    );
    const { prompts } = await client.listPrompts();
    expect(prompts.map((p) => p.name).sort()).toEqual(["design-animation", "learn-from-tour"]);
  });

  it("reads the reference by topic and as resources", async () => {
    expect((await call("get_reference", { topic: "eases" })).value).toContain("spring");
    expect((await call("get_reference", { topic: "json-schema" })).value.type).toBe("object");
    const guidance = await client.readResource({ uri: "motion-studio://guidance" });
    expect(guidance.contents[0]).toMatchObject({ mimeType: "text/markdown" });
    const sample = await client.readResource({ uri: "motion-studio://samples/tour-stagger" });
    const [contents] = sample.contents;
    expect(contents && "text" in contents && loadProject(JSON.parse(contents.text)).ok).toBe(true);
  });

  it("gives prompts with the guidance and a tour sample", async () => {
    const design = await client.getPrompt({
      name: "design-animation",
      arguments: { brief: "A pricing card that lifts on hover", target: "react-css-motion-ts" },
    });
    const text =
      design.messages[0]!.content.type === "text" ? design.messages[0]!.content.text : "";
    expect(text).toContain("A pricing card that lifts on hover");
    expect(text).toContain('"react-css-motion-ts"');
    expect(text).toContain("# Making good animation");

    const tour = await client.getPrompt({
      name: "learn-from-tour",
      arguments: { sample: "tour-triggers" },
    });
    expect(tour.messages[1]!.content).toMatchObject({
      type: "resource",
      resource: { uri: "motion-studio://samples/tour-triggers" },
    });
  });

  it("lists samples and opens one to edit", async () => {
    const { value: samples } = await call("list_samples", { kind: "tour" });
    expect(samples).toHaveLength(6);
    const { value: opened } = await call("get_sample", { id: "hero-entrance", open: true });
    expect(opened.projectId).toBe("hero-entrance");
    expect((await call("list_projects")).value).toEqual([
      expect.objectContaining({ projectId: "hero-entrance", name: heroEntrance.project.name }),
    ]);
  });

  it("builds a project with the edit tools, reporting validation on every edit", async () => {
    const { value: created } = await call("create_project", {
      name: "Badge",
      width: 400,
      height: 200,
    });
    const projectId = created.projectId as string;
    expect(projectId).toBe("badge");

    const added = await call("add_element", {
      projectId,
      element: {
        id: "badge",
        name: "Badge",
        type: "rect",
        frame: { x: 100, y: 50, width: 200, height: 100 },
        style: { backgroundColor: "#7c8cff", borderRadius: 50 },
      },
    });
    expect(added.value.validation.valid).toBe(true);

    await call("add_timeline", {
      projectId,
      timeline: { id: "intro", name: "Intro", trigger: { type: "load" } },
    });
    // A track whose keys are out of order: the edit goes through and validation says why it's wrong.
    const bad = await call("add_track", {
      projectId,
      timelineId: "intro",
      track: {
        id: "badge-scale",
        target: "badge",
        property: "scale",
        keyframes: [
          { t: 300, v: 1 },
          { t: 0, v: 0.9 },
        ],
      },
    });
    expect(bad.isError).toBe(false);
    expect(bad.value.validation).toMatchObject({
      valid: false,
      issues: [expect.objectContaining({ message: "keyframe times must strictly increase" })],
    });

    await call("update_track", {
      projectId,
      timelineId: "intro",
      trackId: "badge-scale",
      changes: { keyframes: [{ t: 0, v: 0.9, ease: "easeOut" }] },
    });
    const fixed = await call("set_keyframe", {
      projectId,
      timelineId: "intro",
      trackId: "badge-scale",
      keyframe: { t: 300, v: 1 },
    });
    expect(fixed.value.validation).toMatchObject({ valid: true, summary: { loadDurationMs: 300 } });

    const { value: project } = await call("get_project", { projectId });
    expect(project.timelines[0].tracks[0].keyframes).toEqual([
      { t: 0, v: 0.9, ease: "easeOut" },
      { t: 300, v: 1 },
    ]);
  });

  it("returns lookup mistakes as tool errors", async () => {
    const missing = await call("get_project", { projectId: "nope" });
    expect(missing).toMatchObject({ isError: true });
    expect(missing.value).toContain('No open project "nope"');

    await call("create_project", { name: "Empty" });
    const noElement = await call("update_element", {
      projectId: "empty",
      elementId: "ghost",
      changes: {},
    });
    expect(noElement).toMatchObject({
      isError: true,
      value: 'No element "ghost". Elements: none.',
    });
  });

  it("validates a document passed inline", async () => {
    const { value } = await call("validate_project", { project: { schemaVersion: 99 } });
    expect(value).toMatchObject({
      valid: false,
      message: expect.stringContaining("newer than this editor supports"),
    });
  });

  it("saves a file the editor opens, and opens it again", async () => {
    await call("get_sample", { id: "loading-dots", open: true });
    const saved = await call("save_project_file", { projectId: "loading-dots", path: "dots" });
    expect(saved.value).toEqual({ saved: true, file: join(dir, "dots.motionstudio.json") });
    const text = await readFile(join(dir, "dots.motionstudio.json"), "utf8");
    expect(text.endsWith("}\n")).toBe(true);
    expect(loadProject(JSON.parse(text)).ok).toBe(true);

    // Saving over another existing file needs overwrite; saving back to its own file doesn't.
    await call("create_project", { name: "Other" });
    await call("add_element", {
      projectId: "other",
      element: { id: "a", name: "A", type: "rect", frame: { x: 0, y: 0, width: 1, height: 1 } },
    });
    const clash = await call("save_project_file", {
      projectId: "other",
      path: "dots.motionstudio.json",
    });
    expect(clash).toMatchObject({
      isError: true,
      value: expect.stringContaining("overwrite: true"),
    });
    expect((await call("save_project_file", { projectId: "loading-dots" })).value.saved).toBe(true);

    const opened = await call("open_project_file", { path: "dots.motionstudio.json" });
    expect(opened.value).toMatchObject({
      projectId: "loading-dots-2",
      validation: { valid: true },
    });
  });

  it("opens an invalid or older file and refuses to save it until it's fixed", async () => {
    const doc = {
      schemaVersion: 1,
      project: { name: "Old", width: 10, height: 10 },
      elements: [],
      timelines: [],
    };
    await writeFile(join(dir, "old.motionstudio.json"), JSON.stringify(doc));
    const old = await call("open_project_file", { path: "old.motionstudio.json" });
    expect(old.value.validation.valid).toBe(true);
    expect(
      (await call("get_project", { projectId: old.value.projectId })).value.schemaVersion,
    ).toBe(11);

    await writeFile(
      join(dir, "broken.motionstudio.json"),
      JSON.stringify({ ...doc, schemaVersion: 11, elements: [{ id: "X" }] }),
    );
    const broken = await call("open_project_file", { path: "broken.motionstudio.json" });
    expect(broken.value.validation.valid).toBe(false);
    const refused = await call("save_project_file", { projectId: broken.value.projectId });
    expect(refused.isError).toBe(true);
    expect(refused.value).toMatchObject({ saved: false });

    await writeFile(join(dir, "not-json.motionstudio.json"), "{");
    expect((await call("open_project_file", { path: "not-json.motionstudio.json" })).isError).toBe(
      true,
    );
  });

  it("does not return unrelated JSON documents as repairable projects", async () => {
    await writeFile(join(dir, "settings.json"), JSON.stringify({ settings: "not a project" }));
    const result = await call("open_project_file", { path: "settings.json" });
    expect(result).toMatchObject({
      isError: true,
      value: expect.stringContaining("does not look like"),
    });
    expect(result.value).not.toContain("not a project");
  });

  it("keeps file tools inside the workspace and preserves files behind symlinks", async () => {
    const other = await mkdtemp(join(tmpdir(), "motion-studio-mcp-other-"));
    try {
      const destination = join(other, "outside.json");
      await writeFile(destination, "{}");
      await symlink(destination, join(dir, "linked.json"));
      await symlink(other, join(dir, "linked-folder"), "dir");
      await call("get_sample", { id: "hero-entrance", open: true });

      expect(await call("open_project_file", { path: destination })).toMatchObject({
        isError: true,
      });
      expect(await call("open_project_file", { path: "linked.json" })).toMatchObject({
        isError: true,
      });
      expect(
        await call("save_project_file", {
          projectId: "hero-entrance",
          path: "linked.json",
          overwrite: true,
        }),
      ).toMatchObject({ isError: true });
      expect(
        await call("export_project", {
          projectId: "hero-entrance",
          outDir: "linked-folder",
          overwrite: true,
        }),
      ).toMatchObject({ isError: true });
      expect(await readFile(destination, "utf8")).toBe("{}");
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });

  it("exports to any target, returning the code or writing the files", async () => {
    await call("get_sample", { id: "hero-entrance", open: true });
    const inline = await call("export_project", {
      projectId: "hero-entrance",
      target: "react-tailwind-motion-ts",
    });
    expect(inline.value).toMatchObject({
      target: "react-tailwind-motion-ts",
      buildFree: false,
      issues: [],
    });
    const main = inline.value.files.find((f: { path: string }) => f.path === inline.value.main);
    expect(main.contents).toContain("motion");
    expect(inline.value.files.filter((f: { contents?: string }) => f.contents)).toHaveLength(1);

    const written = await call("export_project", {
      projectId: "hero-entrance",
      engine: "waapi",
      outDir: "out",
    });
    expect(written.value).toMatchObject({ target: "vanilla-css-waapi-js", buildFree: true });
    expect(await readdir(join(dir, "out"))).toContain("index.html");
    // Writing into a folder that has files in it needs overwrite.
    const again = await call("export_project", {
      projectId: "hero-entrance",
      engine: "waapi",
      outDir: "out",
    });
    expect(again).toMatchObject({ isError: true, value: expect.stringContaining("isn't empty") });

    const wrong = await call("export_project", {
      projectId: "hero-entrance",
      framework: "astro",
      styling: "modules",
    });
    expect(wrong).toMatchObject({
      isError: true,
      value: expect.stringContaining("isn't an export target"),
    });
  });
});

it("binds approximation approval to the reviewed project and target", async () => {
  const {
    value: { projectId },
  } = await call("get_sample", { id: "hero-entrance", open: true });
  const analyze = exporters.analyzeExport;
  const spy = vi.spyOn(exporters, "analyzeExport").mockImplementation((...args) => ({
    ...analyze(...args),
    decision: "review",
    issues: [
      {
        code: "APPROXIMATED_FEATURE",
        severity: "warning",
        message: "Synthetic approximation",
        suggestion: "Review this target.",
      },
    ],
  }));
  try {
    const args = { projectId, target: "vanilla-css-gsap-js" };
    const {
      value: { reviewToken },
    } = await call("validate_project", args);
    expect(reviewToken).toMatch(/^[a-f0-9]{64}$/);
    const accepted = { ...args, acceptReview: reviewToken, contents: "none" };
    expect((await call("export_project", accepted)).isError).toBe(false);
    expect(
      (await call("export_project", { ...accepted, target: "vanilla-css-waapi-js" })).isError,
    ).toBe(true);
    await call("add_timeline", {
      projectId,
      timeline: { id: "extra", name: "Extra", trigger: { type: "load" } },
    });
    const changed = await call("export_project", accepted);
    expect(changed.isError).toBe(true);
    expect(changed.value.reviewToken).not.toBe(reviewToken);
  } finally {
    spy.mockRestore();
  }
});

import demo from "../../fixtures/src/choreography/launch.motionstudio.json" with { type: "json" };
import spec from "../../fixtures/src/choreography/sequence.json" with { type: "json" };
it("previews precise placements and commits only the reviewed sequence", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: demo });
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "review",
    operations: [{ op: "composeSequence", ...spec }],
  };
  const { value: preview } = await call("apply_operations", args);
  expect(preview).toMatchObject({
    ok: true,
    revision: 0,
    capabilities: { liveDependencies: false },
    sequences: [{ durationMs: 1700 }],
  });
  expect(preview.sequences[0].sourceMap[2].toMs).toEqual([1400, 1700]);
  const commit = {
    ...args,
    requestId: "bake",
    candidateDigest: preview.candidateDigest,
    dryRun: false,
  };
  const changed = structuredClone(commit);
  changed.operations[0]!.items[1]!.after!.progress = 0.3;
  expect((await call("apply_operations", changed)).value.issues[0].code).toBe("DIGEST_MISMATCH");
  expect((await call("apply_operations", commit)).value.revision).toBe(1);
  const { value: doc } = await call("get_project", { projectId });
  expect(doc.timelines[0].tracks[2].keyframes[1].t).toBe(1700);
  const again = {
    ...args,
    requestId: "again",
    baseRevision: 1,
    operations: [
      {
        op: "composeSequence",
        version: 1,
        timelineId: "intro",
        items: [{ id: "title", trackIds: ["title-y"], markerId: "beat" }],
      },
    ],
  };
  const review = await call("apply_operations", again);
  doc.timelines[0].markers[0].t = 800;
  await call("set_project", { projectId, project: doc });
  expect(
    (
      await call("apply_operations", {
        ...again,
        requestId: "late",
        dryRun: false,
        candidateDigest: review.value.candidateDigest,
      })
    ).value.issues[0].code,
  ).toBe("STALE_REVISION");
});
describe("atomic operations", () => {
  const projectId = "hero-entrance";
  const batch = {
    projectId,
    version: 1,
    requestId: "preview",
    baseRevision: 0,
    operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
    target: "react-css-motion-js",
    noScript: true,
  };
  beforeEach(async () => {
    await call("get_sample", { id: projectId, open: true });
  });
  it("previews and commits finite timing through the existing revision contract", async () => {
    const args = {
      ...batch,
      target: "vanilla-css-waapi-js",
      noScript: false,
      operations: [
        {
          op: "setPlayback",
          timelineId: "intro",
          playback: { plays: 3, direction: "alternate", gapMs: 100 },
        },
      ],
    };
    const { value: preview } = await call("apply_operations", args);
    expect(preview).toMatchObject({ ok: true, analysis: { decision: "block" }, revision: 0 });
    expect(
      preview.analysis.issues.some((i: { message: string }) =>
        i.message.includes("transforms and opacity"),
      ),
    ).toBe(true);
    const { value: commit } = await call("apply_operations", {
      ...args,
      requestId: "commit-timing",
      candidateDigest: preview.candidateDigest,
      dryRun: false,
    });
    expect(commit).toMatchObject({ ok: true, revision: 1 });
    const { value: doc } = await call("get_project", { projectId });
    expect(doc.timelines[0].playback).toEqual(args.operations[0]!.playback);
  });
  it("serializes competing commits, replays retries and rejects reused IDs", async () => {
    const { value: preview } = await call("apply_operations", batch);
    expect(preview).toMatchObject({ ok: true, revision: 0, analysis: { decision: "block" } });
    expect((await call("get_project", { projectId, includeRevision: true })).value.revision).toBe(
      0,
    );
    const commit = {
      ...batch,
      dryRun: false,
      candidateDigest: preview.candidateDigest,
      requestId: "commit",
    };
    expect(
      (await call("apply_operations", { ...commit, requestId: "preview" })).value.issues[0].code,
    ).toBe("REQUEST_CONFLICT");
    const results = await Promise.all(
      ["commit", "other"].map((requestId) => call("apply_operations", { ...commit, requestId })),
    );
    const success = results.find((r) => !r.isError)!;
    expect(success.value.revision).toBe(1);
    expect(results.find((r) => r.isError)?.value.issues[0].code).toBe("STALE_REVISION");
    expect(
      await call("apply_operations", { ...commit, requestId: success.value.requestId }),
    ).toEqual(success);
    expect((await call("get_project", { projectId, includeRevision: true })).value.revision).toBe(
      1,
    );
  });
  it("rejects tampering, legacy-tool races and invalid drafts", async () => {
    const {
      value: { candidateDigest },
    } = await call("apply_operations", batch);
    const commit = { ...batch, candidateDigest, dryRun: false, requestId: "commit" };
    expect(
      (await call("apply_operations", { ...commit, candidateDigest: "other" })).value.issues[0]
        .code,
    ).toBe("DIGEST_MISMATCH");
    await call("update_element", { projectId, elementId: "orb", changes: { name: "" } });
    expect((await call("apply_operations", commit)).value.issues[0].code).toBe("STALE_REVISION");
    expect(
      (await call("apply_operations", { ...batch, baseRevision: 1, requestId: "repair" })).value
        .issues[0].code,
    ).toBe("INVALID_DRAFT");
  });
  it("requires a new preview after the session closes", async () => {
    const {
      value: { candidateDigest },
    } = await call("apply_operations", batch);
    await call("close_project", { projectId });
    await call("get_sample", { id: projectId, open: true });
    const retry = await call("apply_operations", {
      ...batch,
      candidateDigest,
      requestId: "commit",
      dryRun: false,
    });
    expect(retry.value.issues[0].code).toBe("PREVIEW_EXPIRED");
  });
  it("protects external file edits including whitespace and permits saving a copy", async () => {
    const {
      value: { file },
    } = await call("save_project_file", { projectId, path: "external" });
    const { value: opened } = await call("open_project_file", { path: file });
    const changed = (await readFile(file, "utf8")) + " ";
    await writeFile(file, changed);
    const conflict = await call("save_project_file", {
      projectId: opened.projectId,
      overwrite: true,
    });
    expect(conflict).toMatchObject({
      isError: true,
      value: expect.stringContaining("FILE_CHANGED"),
    });
    expect(await readFile(file, "utf8")).toBe(changed);
    expect(
      (await call("save_project_file", { projectId: opened.projectId, path: "recovered" })).value
        .saved,
    ).toBe(true);
  });
});

it("expires old previews and keeps the same revision for no-op legacy writes", async () => {
  const {
    value: { projectId },
  } = await call("get_sample", { id: "hero-entrance", open: true });
  const args = {
    projectId,
    version: 1,
    baseRevision: 0,
    operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
  };
  const preview = await call("apply_operations", { ...args, requestId: "review" });
  const { value: project } = await call("get_project", { projectId });
  await call("set_project", { projectId, project });
  expect((await call("get_project", { projectId, includeRevision: true })).value.revision).toBe(0);
  const future = Date.now() + 16 * 60_000;
  const clock = vi.spyOn(Date, "now").mockReturnValue(future);
  try {
    const expired = await call("apply_operations", {
      ...args,
      dryRun: false,
      candidateDigest: preview.value.candidateDigest,
      requestId: "apply",
    });
    expect(expired.value.issues[0].code).toBe("PREVIEW_EXPIRED");
  } finally {
    clock.mockRestore();
  }
});

it("discovers recipes and commits exactly the editor's reviewed candidate", async () => {
  const found = (await call("list_samples", { kind: "recipe", query: "card reveal" })).value;
  expect(found.items[0].id).toBe("studio/card-reveal");
  expect((await call("list_samples", { query: "pointer-follow" })).value.suggestion).toContain(
    "unsupported",
  );
  const detail = (await call("get_reference", { topic: "catalog", id: "studio/card-reveal" }))
    .value;
  const resource = await client.readResource({ uri: "motion-studio://catalog/studio/card-reveal" });
  const content = resource.contents[0]!;
  if (!("text" in content)) throw Error("Expected JSON");
  expect(JSON.parse(content.text)).toEqual(detail);
  const {
    value: { projectId },
  } = await call("get_sample", { id: "hero-entrance", open: true });
  const loaded = loadProject(heroEntrance);
  if (!loaded.ok) throw loaded.error;
  const input = { bindings: { card: ["backdrop"] }, params: { durationMs: { token: "fast" } } };
  const candidate = expandRecipe(loaded.project, detail.recipe, { ...input, pack: detail.pack });
  if (!candidate.ok) throw Error("preview failed");
  const args = {
    version: 1,
    projectId,
    requestId: "check",
    baseRevision: 0,
    operations: [{ ...detail.operation, ...input }],
  };
  const preview = (await call("apply_operations", args)).value;
  expect(preview.candidateDigest).toBe(
    createHash("sha256").update(canonicalJson(candidate.project)).digest("hex"),
  );
  expect((await call("get_project", { projectId })).value).toEqual(loaded.project);
  const commit = await call("apply_operations", {
    ...args,
    requestId: "apply",
    dryRun: false,
    candidateDigest: preview.candidateDigest,
  });
  expect(commit.value.revision).toBe(1);
  expect((await call("get_project", { projectId })).value).toEqual(candidate.project);
  const conflict = (
    await call("apply_operations", { ...args, baseRevision: 1, requestId: "repeat" })
  ).value;
  expect(conflict.issues[0].code).toBe("RECIPE_CONFLICT");
});

it("keeps integration files local, refuses edits and still exports with no runner", async () => {
  const {
    value: { projectId },
  } = await call("get_sample", { id: "hero-entrance", open: true });
  const target = "vanilla-css-waapi-js";
  vi.stubEnv("MOTION_STUDIO_INSPECT", "0");
  try {
    const {
      value: { revision },
    } = await call("get_project", { projectId, includeRevision: true });
    const request = { version: 1, projectId, revision, mode: "frame", source: "reference" };
    expect((await call("render_scene", request)).value.status).toBe("unavailable");
    expect((await call("render_scene", { ...request, revision: revision + 1 })).value.status).toBe(
      "incomplete",
    );
    const check = await call("inspect_export", { projectId, target });
    expect(check.value.status).toBe("unavailable");
  } finally {
    vi.unstubAllEnvs();
  }
  const args = { projectId, target, mode: "component", outDir: "delivery" };
  const first = await call("export_project", args);
  expect(first.value.manifest.mode).toBe("component");
  const next = { ...args, overwrite: true };
  expect((await call("export_project", next)).isError).toBe(false);
  const entry = join(dir, "delivery", first.value.main);
  await writeFile(entry, "local changes");
  expect((await call("export_project", next)).value).toMatch(/locally edited/);
  expect(await readFile(entry, "utf8")).toBe("local changes");
  await rm(join(dir, "delivery", "motion-manifest.json"));
  expect((await call("export_project", next)).value).toMatch(/Unowned/);
  expect(await readFile(entry, "utf8")).toBe("local changes");
  expect((await call("export_project", { projectId, target, mode: "binding" })).isError).toBe(true);
});

it("pages compatible recipes and applies multiple versioned clips atomically", async () => {
  const filters = {
    intent: "calm dashboard entrance",
    kinds: ["rect", "rect", "rect"],
    ids: ["c", "b", "a"],
    targetId: "vanilla-css-waapi-js",
    durationBudgetMs: 900,
    reduced: false,
    limit: 1,
  };
  const page = (await call("list_samples", filters)).value;
  expect(page.items[0]).toMatchObject({
    id: "studio/card-reveal",
    durationMs: 760,
    bindings: { card: filters.ids },
  });
  expect(page.supportedOutputs[page.items[0].outputGroup]).toContain(filters.targetId);
  expect(
    (await call("list_samples", { ...filters, offset: page.nextOffset })).value.items[0].id,
  ).toBe("studio/blur-rise");
  const detail = (await call("get_reference", { topic: "catalog", id: "studio/blur-rise" })).value;
  expect(detail.metadata.key).toBe("studio/blur-rise@1.0.0");
  const { projectId } = (await call("get_sample", { id: "hero-entrance", open: true })).value;
  const op = (id: string) => ({
    op: "applyRecipe",
    recipeId: "studio/" + id,
    version: "1.0.0",
    bindings: { item: ["backdrop"] },
    params: { durationMs: { token: "fast" } },
  });
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "pair",
    operations: [op("blur-rise"), op("press-response")],
  };
  const original = (await call("get_project", { projectId })).value;
  const rejected = (
    await call("apply_operations", {
      ...args,
      requestId: "overlap",
      operations: [op("blur-rise"), op("soft-exit")],
    })
  ).value;
  expect(rejected.issues[0].code).toBe("RECIPE_CONFLICT");
  expect((await call("get_project", { projectId })).value).toEqual(original);
  const preview = (await call("apply_operations", args)).value;
  const commit = (
    await call("apply_operations", {
      ...args,
      requestId: "commit-pair",
      candidateDigest: preview.candidateDigest,
      dryRun: false,
    })
  ).value;
  expect(commit.revision).toBe(1);
  const saved = (await call("get_project", { projectId })).value;
  expect(saved.timelines.slice(-2).map((t: { name: string }) => t.name)).toEqual([
    "Blur rise",
    "Press response",
  ]);
});

it("previews a v9 mask and commits the same candidate at the reviewed revision", async () => {
  const { projectId } = (await call("get_sample", { id: "hero-entrance", open: true })).value;
  const operation = {
    op: "applyEffect",
    target: "backdrop",
    effect: "circleReveal",
    timelineId: "intro",
    durationMs: 800,
    centerPct: [50, 50],
    radiusPx: [0, 250],
    ease: "linear",
  };
  const batch = {
    projectId,
    version: 1,
    baseRevision: 0,
    requestId: "mask",
    operations: [operation],
  };
  const preview = (await call("apply_operations", batch)).value;
  expect(preview.candidateDigest).toBeTruthy();
  const commit = (
    await call("apply_operations", {
      ...batch,
      requestId: "mask-commit",
      dryRun: false,
      candidateDigest: preview.candidateDigest,
    })
  ).value;
  expect(commit.revision).toBe(1);
  const saved = (await call("get_project", { projectId })).value;
  expect(saved.schemaVersion).toBe(11);
  expect(saved.timelines[0].tracks.at(-1)).toMatchObject({
    property: "maskRadius",
    keyframes: [{ v: 0 }, { v: 250 }],
  });
  expect((await call("get_reference", { topic: "properties" })).value).toContain("circleReveal");
});

import controlsSample from "../../../examples/controls.motionstudio.json" with { type: "json" };
it("reviews and commits a behavior and replays only normalized events", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: controlsSample });
  const behavior = { version: 1, preset: "dragY" };
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "show",
    operations: [{ op: "setBehavior", target: "cta0", behavior }],
  };
  const { value: preview } = await call("apply_operations", args);
  expect(preview.ok).toBe(true);
  expect(
    (
      await call("apply_operations", {
        ...args,
        dryRun: false,
        requestId: "confirm",
        candidateDigest: preview.candidateDigest,
      })
    ).value.revision,
  ).toBe(1);
  const replay = {
    behavior,
    events: [
      { type: "focus", at: 0 },
      { type: "press", at: 75, key: "Enter" },
    ],
  };
  const result = await call("get_reference", { topic: "behavior", replay });
  expect(result.value[1]).toMatchObject({ state: "pressed", pose: { scale: 1.02 } });
  expect(
    (
      await call("get_reference", {
        topic: "behavior",
        replay: { behavior, events: [{ type: "script", at: 0 }] },
      })
    ).isError,
  ).toBe(true);
});

import { heroBrief } from "@motion-studio/fixtures";
it("previews a compact family then commits only the chosen artboard and analyzes it", async () => {
  const {
    value: { projectId },
  } = await call("create_project", { name: "Family" });
  const op = { op: "composeScene", mode: "layout", brief: heroBrief, choice: 4 };
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "hero",
    operations: [op],
    target: "vanilla-css-waapi-js",
  };
  const { value: preview } = await call("apply_operations", args);
  expect(preview.scenes).toHaveLength(6);
  expect(preview.scenes[4]).toMatchObject({
    target: "allow",
    size: [375, 812],
    roleMap: { title: "scene-title" },
    digest: preview.candidateDigest,
  });
  expect(preview.scenes[4]).not.toHaveProperty("project");
  const commit = {
    ...args,
    requestId: "select",
    candidateDigest: preview.candidateDigest,
    dryRun: false,
  };
  expect(
    (
      await call("apply_operations", {
        ...commit,
        requestId: "wrong",
        operations: [{ ...op, choice: 3 }],
      })
    ).value.issues[0].code,
  ).toBe("DIGEST_MISMATCH");
  expect((await call("apply_operations", commit)).value.revision).toBe(1);
  const analysis = await call("apply_operations", {
    ...args,
    baseRevision: 1,
    requestId: "inspect",
    operations: [{ ...op, mode: "analyze", choice: 0 }],
  });
  expect(analysis.value.scenes).toHaveLength(1);
  expect(analysis.value.changes).toEqual([]);
  expect(
    (await call("apply_operations", { ...args, requestId: "stale" })).value.issues[0].code,
  ).toBe("STALE_REVISION");
});

import flipScene from "../../../examples/depth/card-flip.motionstudio.json" with { type: "json" };
it("reviews depth projections, rejects invalid planes and commits only the reviewed camera", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: { ...flipScene, depth: undefined } });
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "pose",
    operations: [{ op: "setDepth", depth: flipScene.depth }],
    target: "vanilla-css-waapi-js",
  };
  const { value: preview } = await call("apply_operations", args);
  expect(preview.projection[0].layers[0].planeDistance).toBe(800);
  expect(preview.projection[1].layers.every((el: { hidden: boolean }) => el.hidden)).toBe(true);
  const invalid = await call("apply_operations", {
    ...args,
    requestId: "unsafe",
    operations: [
      { op: "setDepth", depth: { ...flipScene.depth, camera: { perspectivePx: 800, dolly: 760 } } },
    ],
  });
  expect(invalid.value.issues[0].path).toContain("depth");
  expect(
    (
      await call("apply_operations", {
        ...args,
        dryRun: false,
        candidateDigest: preview.candidateDigest,
        requestId: "apply-pose",
      })
    ).value.revision,
  ).toBe(1);
  expect((await call("get_project", { projectId })).value.depth.durationMs).toBe(1400);
});

it("reviews and commits a bounded simulation exactly once", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: heroEntrance });
  const spec = { version: 1, kind: "bounce", durationMs: 1500, seed: 42 };
  const args = {
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "review",
    operations: [{ op: "bakeSimulation", id: "fall", spec }],
    target: "vanilla-css-waapi-js",
  };
  const { value: preview } = await call("apply_operations", args);
  expect(preview.simulation.impacts[0].timeMs).toBeCloseTo(707.10678, 4);
  expect(preview.simulation.positionError).toBeLessThan(0.5);
  const budget = await call("apply_operations", {
    ...args,
    requestId: "budget",
    operations: [{ op: "bakeSimulation", spec, keyBudget: 2 }],
  });
  expect(budget.value.issues[0]).toMatchObject({
    code: "SIMULATION_BUDGET",
    path: "operations[0]",
  });
  const commit = {
    ...args,
    dryRun: false,
    candidateDigest: preview.candidateDigest,
    requestId: "bake",
  };
  expect((await call("apply_operations", commit)).value.revision).toBe(1);
  expect((await call("apply_operations", commit)).value.revision).toBe(1);
  const project = (await call("get_project", { projectId })).value;
  expect(project.timelines.at(-1).tracks[0].target).toBe("fall-1");
  expect(project.simulation).toBeUndefined();
});

it("reviews two directions without edits and commits only the selected digest once", async () => {
  const { launch } = await import("@motion-studio/core/direction");
  const {
    value: { projectId },
  } = await call("create_project", { name: "Product", width: 1440, height: 900 });
  const read = async () => (await call("get_project", { projectId, includeRevision: true })).value;
  const before = await read();
  const files = await readdir(dir);
  const args = { projectId, baseRevision: 0, brief: launch };
  const { value: plan } = await call("plan_direction", args);
  expect(plan.candidates).toHaveLength(2);
  expect(plan.candidates[0].evidence.status).not.toBe("passed");
  expect(await read()).toEqual(before);
  expect(await readdir(dir)).toEqual(files);
  const choice = plan.candidates[1];
  const { value: preview } = await call("apply_operations", choice.preview);
  expect(preview.candidateDigest).toBe(choice.digest);
  const batch = {
    ...choice.preview,
    requestId: "commit-direction",
    dryRun: false,
    candidateDigest: choice.digest,
  };
  expect(
    (
      await call("apply_operations", {
        ...batch,
        requestId: "mismatch",
        candidateDigest: plan.candidates[0].digest,
      })
    ).value.issues[0].code,
  ).toBe("DIGEST_MISMATCH");
  expect(await read()).toEqual(before);
  expect((await call("apply_operations", batch)).value.revision).toBe(1);
  expect((await call("apply_operations", batch)).value.revision).toBe(1);
  expect((await call("plan_direction", args)).value.issues[0].code).toBe("STALE_REVISION");
  expect((await call("apply_operations", plan.candidates[0].preview)).value.issues[0].code).toBe(
    "STALE_REVISION",
  );
  expect((await read()).project.timelines.at(-1).name).toBe("Launch · slide");
}, 30000);

it("returns an outline and counted changes for large projects, and the full forms by default", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: heroEntrance });
  const spec = { version: 1, kind: "confetti", durationMs: 1500, seed: 9, count: 12 };
  const bake = {
    version: 1,
    projectId,
    baseRevision: 0,
    operations: [{ op: "bakeSimulation", id: "burst", spec, fadeOutMs: 200 }],
  };
  const baked = (await call("apply_operations", { ...bake, requestId: "bake-preview" })).value;
  const commit = await call("apply_operations", {
    ...bake,
    requestId: "bake-commit",
    dryRun: false,
    candidateDigest: baked.candidateDigest,
    detail: "summary",
  });
  expect(commit.value.revision).toBe(1);
  expect(commit.value.changeSummary).toMatchObject({ count: 1, byTimeline: { burst: 1 } });

  // A retime changes every key, which is what makes a full response large.
  const retime = {
    version: 1,
    projectId,
    baseRevision: 1,
    operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
  };
  const full = (await call("apply_operations", { ...retime, requestId: "full" })).value;
  const short = (
    await call("apply_operations", { ...retime, requestId: "short", detail: "summary" })
  ).value;
  expect(full.changes.length).toBeGreaterThan(5);
  expect(full).not.toHaveProperty("changeSummary");
  expect(short).not.toHaveProperty("changes");
  expect(short.changeSummary).toMatchObject({
    count: full.changes.length,
    byTimeline: { intro: full.changes.length },
  });
  expect(short.changeSummary.first).toHaveLength(5);
  expect(short.candidateDigest).toBe(full.candidateDigest);
  expect(JSON.stringify(short).length).toBeLessThan(JSON.stringify(full).length);

  const whole = (await call("get_project", { projectId, includeRevision: true })).value;
  const outline = (await call("get_project", { projectId, includeRevision: true, summary: true }))
    .value;
  expect(outline.revision).toBe(1);
  expect(outline.project.elements.map((e: { id: string }) => e.id)).toEqual(
    whole.project.elements.map((e: { id: string }) => e.id),
  );
  const burst = outline.project.timelines.find((t: { id: string }) => t.id === "burst");
  expect(burst.tracks).toContainEqual({
    id: "burst-1-x",
    target: "burst-1",
    property: "x",
    startMs: expect.any(Number),
    endMs: expect.any(Number),
  });
  expect(JSON.stringify(outline)).not.toContain("keyframes");
  expect(JSON.stringify(outline).length).toBeLessThan(JSON.stringify(whole).length / 3);
});

it("keeps sequence placements but counts the source map in summary detail", async () => {
  const {
    value: { projectId },
  } = await call("set_project", { project: heroEntrance });
  const outline = (await call("get_project", { projectId, includeRevision: true, summary: true }))
    .value;
  const timeline = outline.project.timelines.find((t: { id: string }) => t.id === "intro");
  const trackIds: string[] = timeline.tracks.map((t: { id: string }) => t.id);
  const request = {
    version: 1,
    projectId,
    baseRevision: outline.revision,
    operations: [
      {
        op: "composeSequence",
        version: 1,
        timelineId: "intro",
        items: [
          { id: "first", trackIds: trackIds.slice(0, 2), atMs: 0 },
          { id: "rest", trackIds: trackIds.slice(2), after: { id: "first", progress: 0.5 } },
        ],
      },
    ],
  };
  const full = (await call("apply_operations", { ...request, requestId: "seq-full" })).value;
  const short = (
    await call("apply_operations", { ...request, requestId: "seq-short", detail: "summary" })
  ).value;
  const [fullSeq] = full.sequences;
  const [shortSeq] = short.sequences;
  expect(fullSeq.sourceMap.length).toBe(trackIds.length);
  expect(shortSeq).not.toHaveProperty("sourceMap");
  expect(shortSeq).not.toHaveProperty("trackIds");
  expect(shortSeq.placements).toEqual(fullSeq.placements);
  expect(shortSeq.trackCount).toBe(trackIds.length);
  expect(shortSeq.sourceMapSummary.map((i: { itemId: string }) => i.itemId)).toEqual([
    "first",
    "rest",
  ]);
  expect(
    shortSeq.sourceMapSummary.reduce((n: number, i: { tracks: number }) => n + i.tracks, 0),
  ).toBe(trackIds.length);
  expect(short.candidateDigest).toBe(full.candidateDigest);
  expect(JSON.stringify(short).length).toBeLessThan(JSON.stringify(full).length);
});
