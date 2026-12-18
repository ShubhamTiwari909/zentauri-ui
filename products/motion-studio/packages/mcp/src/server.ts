import { MediaJobs, requestSchema } from "./media-jobs/jobs";
import { replayBehavior, replaySchema } from "@motion-studio/core";
import { renderScene, visualSchema } from "./visual";
import { recipeFilters, findRecipes } from "./recipe-search";
import { catalog, discover, detail } from "./catalog";
import { createHash } from "node:crypto";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { BRAND, type Project } from "@motion-studio/core";
import {
  analyzeExport,
  createDelivery,
  DEFAULT_EXPORT_OPTIONS,
  EXPORT_TARGETS,
  exportProject,
  formatBundle,
  targetId,
  type ExportOptions,
} from "@motion-studio/exporters";
import { z } from "zod";
import packageJson from "../package.json" with { type: "json" };
import {
  FileError,
  projectPath,
  readDocument,
  resolvePath,
  writeBundle,
  writeProjectFile,
} from "./files";
import {
  GUIDANCE,
  projectJsonSchema,
  REFERENCE,
  REFERENCE_TOPICS,
  SCHEMA_SUMMARY,
} from "./reference";
import { getSample, listSamples, SAMPLE_IDS, TOUR_IDS } from "./samples";
import { inspectExport, localRunner } from "./inspection";
import { directionSchema, planBrief } from "./direction";
import { applyBatch, batchSchema } from "./operations";
import { outline } from "./outline";
import { report, validate } from "./validate";
import {
  addElement,
  addTimeline,
  addTrack,
  EditError,
  newDraft,
  removeElement,
  removeKeyframe,
  removeTimeline,
  removeTrack,
  setKeyframe,
  toDraft,
  updateElement,
  updateTimeline,
  updateTrack,
  Workspace,
  type Draft,
} from "./workspace";

export type ServerOptions = {
  /** Explicit opt-in for a trusted local server only. */
  mediaJobs?: boolean;
  /** Root for local file access and relative paths. Defaults to the process's working directory. */
  cwd?: string;
};

function exportCheck(project: Project, options: ExportOptions, noScript: boolean) {
  const analysis = analyzeExport(project, options, { noScript });
  if (analysis.decision !== "review") return { analysis };
  const reviewToken = createHash("sha256")
    .update(
      JSON.stringify([
        project,
        targetId(options),
        options.images ?? "embedded",
        noScript,
        analysis,
      ]),
    )
    .digest("hex");
  return { analysis, reviewToken };
}

function targetById(id: string) {
  const options = EXPORT_TARGETS.find((t) => targetId(t) === id);
  if (!options)
    throw new EditError(
      `No export target "${id}". Targets look like "vanilla-css-gsap-js"; get_reference with topic "exports" lists them all.`,
    );
  return options;
}
const noScriptConstraint = z
  .boolean()
  .default(false)
  .describe("Require playback without browser JavaScript, including the host framework.");
class DeliveryError extends Error {
  constructor(readonly result: Record<string, unknown>) {
    super("Export requires attention");
  }
}

const INSTRUCTIONS = `${BRAND.name} designs web animation as a JSON project (${BRAND.projectFileExtension}) and exports it as code for many stacks.
Check validate_project with target and optional noScript before export_project. Review approximations before supplying acceptReview.
For atomic edits, call get_project with includeRevision, preview apply_operations with dryRun true, then commit the identical batch with a fresh requestId, dryRun false and the returned candidateDigest.
Workflow: read get_reference (start with "overview" and "guidance"), look at a sample or the feature tour (list_samples, get_sample), create_project, add elements, timelines, tracks and keyframes, validate_project and fix every issue it reports, then save_project_file for the editor and export_project for code.
Edits work on open projects by projectId and may leave a project invalid between steps: every edit returns the validation, with the schema's messages verbatim.`;

const text = (value: unknown): CallToolResult => ({
  content: [
    { type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) },
  ],
});

const failure = (message: string): CallToolResult => ({
  content: [{ type: "text", text: message }],
  isError: true,
});

/** Run a tool, turning the errors it expects into tool errors the model can read and act on. */
async function run(body: () => unknown): Promise<CallToolResult> {
  try {
    const value = await body();
    return typeof value === "object" &&
      value !== null &&
      ("analysis" in value ||
        "status" in value ||
        "candidateDigest" in value ||
        "revision" in value)
      ? { ...text(value), structuredContent: value as Record<string, unknown> }
      : text(value);
  } catch (error) {
    if (error instanceof DeliveryError)
      return { ...text(error.result), structuredContent: error.result, isError: true };
    if (error instanceof EditError || error instanceof FileError) return failure(error.message);
    throw error;
  }
}

const object = z.record(z.string(), z.unknown());
const projectId = z
  .string()
  .describe("The open project's id, from create_project, get_sample or open_project_file.");
const changes = object.describe(
  "Fields to change. A field set to null is removed; any other value replaces the field.",
);

const read = { readOnlyHint: true, openWorldHint: false } as const;
const edit = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
} as const;

export function createServer({
  cwd = process.cwd(),
  mediaJobs = false,
}: ServerOptions = {}): McpServer {
  const server = new McpServer(
    { name: "motion-studio", title: BRAND.name, version: packageJson.version },
    { instructions: INSTRUCTIONS },
  );
  const workspace = new Workspace();
  const saving = new Set<string>();
  if (mediaJobs) {
    const jobs = new MediaJobs(cwd);
    function mediaError(error: unknown, path: string) {
      const message =
        error instanceof Error && !error.message.includes("/")
          ? error.message
          : "Local media operation failed.";
      const value = {
        status: "blocked",
        issues: [
          {
            code: "MEDIA_BLOCKED",
            path,
            message,
            suggestion:
              "Check media_capabilities, refresh the revision and reduce range or dimensions.",
          },
        ],
      };
      return { ...text(value), structuredContent: value, isError: true };
    }
    server.registerTool(
      "media_capabilities",
      {
        description: "Discover local PNG, alpha, WebM, audio and work limits.",
        inputSchema: {},
        annotations: read,
      },
      () => run(() => jobs.capabilities()),
    );
    server.registerTool(
      "media_start",
      {
        description:
          "Start one local offline render of a project revision. Use a half-open rangeMs, fps {num,den}, width, height, format and alpha. Only png-sequence and opaque WebM are supported. Poll media_status for the manifest and result directory. Optional sidecar times are clip-relative except scene inMs.",
        inputSchema: requestSchema,
        annotations: edit,
      },
      async (request) => {
        try {
          const entry = workspace.get(request.projectId);
          if (entry.revision !== request.revision)
            return mediaError(Error("Stale revision."), "revision");
          const doc = validate(entry.draft);
          if (!doc.ok) return mediaError(Error("Invalid project."), "projectId");
          return text(await jobs.start(request, doc.project));
        } catch (error) {
          return mediaError(error, "request");
        }
      },
    );
    for (const cancel of [false, true])
      server.registerTool(
        cancel ? "media_cancel" : "media_status",
        {
          description: cancel
            ? "Cancel an active render in this session. Completed files are preserved."
            : "Read local job progress, relative output directory, manifest path and SHA-256.",
          inputSchema: { id: z.string().uuid() },
          annotations: cancel ? edit : read,
        },
        ({ id }) => {
          try {
            return text(jobs.get(id, cancel));
          } catch (error) {
            return mediaError(error, "id");
          }
        },
      );
  }

  /** Apply an edit to an open project and report it with the project's validation. */
  const editProject = (id: string, change: (draft: Draft) => string) =>
    run(() => {
      const { draft } = workspace.get(id);
      const next = structuredClone(draft);
      const summary = change(next);
      workspace.replace(id, next);
      return { projectId: id, change: summary, validation: report(validate(next)) };
    });

  /* ------------------------------------------------------------ reference */

  server.registerTool(
    "get_reference",
    {
      title: "Read the project format reference",
      description:
        'What a project can contain and how to animate well, by topic: direction, simulation, behavior (optional replay with behavior and ordered events), catalog (optional id for recipe data and tokens), overview, elements, styles, properties, eases, stagger, triggers, rules, exports, guidance. "all" is every topic; "json-schema" is the project\'s JSON Schema.',
      inputSchema: {
        replay: replaySchema.optional(),
        topic: z
          .enum([...REFERENCE_TOPICS, "simulation", "behavior", "catalog", "all", "json-schema"])
          .default("overview"),
        id: z.string().optional(),
      },
      annotations: read,
    },
    ({ topic, id, replay }) =>
      run(() =>
        topic === "simulation"
          ? "Use apply_operations with one bakeSimulation operation. Choose a fresh id, origin [x,y], quality standard or fine and optional keyBudget up to 20000. spec requires version 1, kind bounce, spring, inertia, orbit, wave, noise or confetti, uint32 seed and durationMs 100–10000. Optional count 1–200, stepHz 120, initial {x,y,vx,vy}, gravityY, floorY, walls, damping, restitution, radius, periodMs, spread, spawnMs, lifetimeMs, palette, force {x,y,strength}, recordedInputs [{atMs,vx,vy}]. Positions in local CSS pixels, velocities per second. Dynamic forces need finite recorded inputs. Inspect simulation error, keys, bytes and impact times. Optional fadeOutMs fades every layer out that long after the simulation ends; otherwise a layer holds its last pose for the rest of the piece. One bakeSimulation per batch. Commit the reviewed digest to append ordinary editable load tracks."
          : topic === "behavior"
            ? replay
              ? replayBehavior(replay)
              : "setBehavior accepts target and behavior {version:1,preset:magnetic|hoverLift|press|dragX|dragY} or null. Use a static text or rectangle and Vanilla CSS WAAPI JS or React CSS WAAPI TS. Replay up to 128 events with at in ms, type enter/leave/focus/blur/reset/escape, press/release with key Enter or space, down/move/up/cancel with id,x,y or arrow with direction -1 or 1."
            : topic === "catalog"
              ? id
                ? detail(id)
                : catalog
              : topic === "all"
                ? `${SCHEMA_SUMMARY}\n\n${GUIDANCE}`
                : topic === "json-schema"
                  ? projectJsonSchema()
                  : REFERENCE[topic],
      ),
  );

  /* ------------------------------------------------------------ samples */

  server.registerTool(
    "list_samples",
    {
      title: "List sample projects",
      description:
        'Use kind recipe with intent, ordered kinds and ids, text for split timing, trigger, family, durationBudgetMs, reduced or targetId. Page via offset and limit. Each outputGroup indexes supportedOutputs. Supply query to search all kinds, including recipes and presets. Use get_reference topic catalog with id for details. The sample projects ("sample": finished pieces) and the feature tour ("tour": every option, each layer labelled with its setting), with the triggers, properties, eases and stagger each one uses.',
      inputSchema: {
        ...recipeFilters,
        kind: z.enum(["sample", "tour", "preset", "recipe"]).optional(),
        query: z.string().max(200).optional(),
      },
      annotations: read,
    },
    ({ kind, query, ...filters }) =>
      run(() =>
        Object.keys(filters).length
          ? findRecipes({ ...filters, intent: filters.intent ?? query })
          : query !== undefined || kind === "preset" || kind === "recipe"
            ? discover(query ?? "", kind)
            : listSamples(kind),
      ),
  );

  server.registerTool(
    "get_sample",
    {
      title: "Get a sample project",
      description:
        "A sample or tour project as a complete project file, to learn from. With open: true it also opens a copy to edit, and returns its projectId.",
      inputSchema: { id: z.enum(SAMPLE_IDS), open: z.boolean().default(false) },
      annotations: read,
    },
    ({ id, open }) =>
      run(() => {
        const project = getSample(id);
        if (!open) return project;
        return { projectId: workspace.open(toDraft(project), id), project };
      }),
  );

  /* ------------------------------------------------------------ projects */

  server.registerTool(
    "create_project",
    {
      title: "Create a project",
      description: "Open a new, empty project: an artboard with no elements or timelines.",
      inputSchema: {
        name: z.string().min(1),
        width: z.number().int().positive().default(1280).describe("Artboard width in px."),
        height: z.number().int().positive().default(720).describe("Artboard height in px."),
      },
      annotations: edit,
    },
    ({ name, width, height }) =>
      run(() => {
        const draft = newDraft(name, width, height);
        return { projectId: workspace.open(draft, name), project: draft };
      }),
  );

  server.registerTool(
    "list_projects",
    {
      title: "List open projects",
      description:
        "The projects open in this session, with their ids and the files they came from.",
      annotations: read,
    },
    () => run(() => workspace.list()),
  );

  server.registerTool(
    "get_project",
    {
      title: "Get a project",
      description:
        "An open project's whole document, as it stands (it may be invalid mid-edit). A project with baked simulations can be hundreds of kilobytes; pass summary for an outline.",
      inputSchema: {
        projectId,
        includeRevision: z
          .boolean()
          .default(false)
          .describe("Return {project,revision} for use with apply_operations."),
        summary: z
          .boolean()
          .default(false)
          .describe(
            "Return an outline instead of the document: layer ids and types, and each track's id, target, property and time span, without keyframes. Use it on large projects.",
          ),
      },
      annotations: read,
    },
    ({ projectId: id, includeRevision, summary }) =>
      run(() => {
        const { draft, revision } = workspace.get(id);
        const body = summary ? outline(draft) : draft;
        return includeRevision ? { project: body, revision } : body;
      }),
  );

  server.registerTool(
    "plan_direction",
    {
      title: "Compare creative directions",
      description:
        "Review a structured brief locally. Never saves the project. Optional capture writes local evidence reports only when inspection is enabled. Preview the chosen operation with apply_operations before explicit commit. See get_reference direction.",
      inputSchema: directionSchema,
      annotations: edit,
    },
    (args, extra) =>
      run(async () => {
        const result = await planBrief(workspace, args, cwd, extra.signal);
        if (!result.ok) throw new DeliveryError(result);
        return result;
      }),
  );

  server.registerTool(
    "apply_operations",
    {
      title: "Preview or commit an atomic animation edit",
      description:
        "Use get_project with includeRevision first. Preview directMotion using a plan_direction candidate, bakeSimulation (see get_reference simulation), setDepth (depth null to reset or {version:1,durationMs:0..5000,camera:{perspectivePx,origin:[0.5,0.5],panX,panY,dolly,zoom,to:{panX,panY,dolly,zoom}},layers:[{id,translateZ,rotateX,rotateY,backface:visible|hidden,to:{translateZ,rotateX,rotateY}}]}. Linear load motion, Vanilla CSS WAAPI JS only), composeScene (one operation, mode layout, fit or analyze, version 1 brief with template hero, feature-grid, product-showcase or cta, sizes [[1440,900],[375,812]], roles with title and action, optional brand and variants, zero-based choice. Start on an empty project or explicitly replace unlocked layers. analyze and fit measure the layers already in the project, so the brief's copy is ignored; try new copy with layout and replace. fit re-lays only the template's roles and reports other top-level layers that no longer fit. Each scene's target names the export target its decision is for. Inspect scenes, preview your choice then commit and save each copy separately), setBehavior (see get_reference behavior), scaleTime (optional keys, markers and stagger policy), setEase (including springs), setTransform, setTrigger, setPlayback (load timeline, playback or null), alignMarker (trackIds, markerId, edge and offsetMs), composeSequence (version 1, timelineId, items with id and trackIds or nested items, atMs or after with id and progress, offsetMs, speed or durationMs, reverse, optional whole-timeline playback, see get_reference guidance), applyEffect (timelineId, target, effect, durationMs, optional startMs and ease, see properties), or applyRecipe (discover with list_samples kind recipe). Supply target for export diagnostics. Pass detail summary to get counts instead of every key change and every sequence source map (placements are kept). composeSequence and scaleTime act on one timeline: recipes, directions and simulations each create their own, so sequence each separately. Commit the same operations and baseRevision using a fresh requestId, dryRun false and candidateDigest. Retry with the same commit requestId. Does not save a file.",
      inputSchema: batchSchema,
      annotations: edit,
    },
    (args) =>
      run(() => {
        const result = applyBatch(workspace, args);
        if (!result.ok) throw new DeliveryError(result);
        return result;
      }),
  );

  server.registerTool(
    "set_project",
    {
      title: "Replace a project's document",
      description:
        "Replace an open project's whole document with `project`, or open it as a new project when projectId is left out. Returns the validation.",
      inputSchema: { projectId: projectId.optional(), project: object },
      annotations: edit,
    },
    ({ projectId: id, project }) =>
      run(() => {
        const draft = toDraft(project);
        let opened = id;
        if (opened === undefined) {
          const name = typeof draft.project?.name === "string" ? draft.project.name : "project";
          opened = workspace.open(draft, name);
        } else {
          workspace.get(opened);
          workspace.replace(opened, draft);
        }
        return { projectId: opened, validation: report(validate(draft)) };
      }),
  );

  server.registerTool(
    "close_project",
    {
      title: "Close a project",
      description: "Forget an open project. Unsaved changes are lost.",
      inputSchema: { projectId },
      annotations: { ...edit, destructiveHint: true },
    },
    ({ projectId: id }) =>
      run(() => {
        workspace.get(id);
        workspace.close(id);
        return `Closed "${id}".`;
      }),
  );

  server.registerTool(
    "validate_project",
    {
      title: "Validate a project",
      description:
        "Check an open project (projectId) or any document (project) against the schema, migrating older versions. Reports every issue with the schema's message verbatim, its JSON path and its place by id; when valid, a summary with each timeline's duration. Pass target to check export requirements without generating files.",
      inputSchema: {
        projectId: projectId.optional(),
        project: object.optional(),
        target: z.string().optional(),
        images: z.enum(["embedded", "separate"]).default("embedded"),
        noScript: noScriptConstraint,
      },
      annotations: read,
    },
    ({ projectId: id, project, target, noScript, images }) =>
      run(() => {
        if (project === undefined && id === undefined)
          throw new EditError("Pass a projectId or a project to validate.");
        const validation = validate(project ?? workspace.get(id!).draft);
        if (!validation.ok || (target === undefined && !noScript)) return report(validation);
        const options = target === undefined ? DEFAULT_EXPORT_OPTIONS : targetById(target);
        return {
          ...report(validation),
          ...exportCheck(validation.project, { ...options, images }, noScript),
        };
      }),
  );

  /* ------------------------------------------------------------ elements */

  server.registerTool(
    "add_element",
    {
      title: "Add an element",
      description:
        'Add a layer: { id, name, type: "text" | "rect" | "ellipse" | "group" | "path" | "image", frame: { x, y, width, height }, style?, parentId?, and content (text), d and viewBox (path) or src and alt (image) }. It goes on top of the stack, or at `index` (0 is the bottom).',
      inputSchema: { projectId, element: object, index: z.number().int().optional() },
      annotations: edit,
    },
    ({ projectId: id, element, index }) =>
      editProject(id, (draft) => addElement(draft, element, index)),
  );

  server.registerTool(
    "update_element",
    {
      title: "Update an element",
      description:
        "Change a layer's fields. `frame` and `style` merge field by field (null removes one); other fields are replaced. Changing `id` renames every reference to it. `index` moves it in the stack (0 is the bottom).",
      inputSchema: {
        projectId,
        elementId: z.string(),
        changes: changes.default({}),
        index: z.number().int().optional(),
      },
      annotations: edit,
    },
    ({ projectId: id, elementId, changes: fields, index }) =>
      editProject(id, (draft) => updateElement(draft, elementId, fields, index)),
  );

  server.registerTool(
    "remove_element",
    {
      title: "Remove an element",
      description:
        "Remove a layer, the layers inside it, the tracks that animate or follow any of them, and the timelines they trigger.",
      inputSchema: { projectId, elementId: z.string() },
      annotations: { ...edit, destructiveHint: true },
    },
    ({ projectId: id, elementId }) => editProject(id, (draft) => removeElement(draft, elementId)),
  );

  /* ------------------------------------------------------------ timelines */

  server.registerTool(
    "add_timeline",
    {
      title: "Add a timeline",
      description:
        'Add a timeline: { id, name, trigger: { type: "load" } (or hover, click, scroll, view, pin with their fields), tracks?: [], markers?: [] }.',
      inputSchema: { projectId, timeline: object },
      annotations: edit,
    },
    ({ projectId: id, timeline }) => editProject(id, (draft) => addTimeline(draft, timeline)),
  );

  server.registerTool(
    "update_timeline",
    {
      title: "Update a timeline",
      description:
        "Change a timeline's id, name, trigger or markers. Each field given replaces the old one (a new trigger replaces the whole trigger).",
      inputSchema: { projectId, timelineId: z.string(), changes },
      annotations: edit,
    },
    ({ projectId: id, timelineId, changes: fields }) =>
      editProject(id, (draft) => updateTimeline(draft, timelineId, fields)),
  );

  server.registerTool(
    "remove_timeline",
    {
      title: "Remove a timeline",
      description: "Remove a timeline and its tracks.",
      inputSchema: { projectId, timelineId: z.string() },
      annotations: { ...edit, destructiveHint: true },
    },
    ({ projectId: id, timelineId }) =>
      editProject(id, (draft) => removeTimeline(draft, timelineId)),
  );

  /* ------------------------------------------------------------ tracks */

  server.registerTool(
    "add_track",
    {
      title: "Add a track",
      description:
        "Add a track to a timeline: { id, target: element id, property, keyframes: [{ t, v, ease? }], stagger?, path? }. Keyframes can also be added one by one with set_keyframe.",
      inputSchema: { projectId, timelineId: z.string(), track: object },
      annotations: edit,
    },
    ({ projectId: id, timelineId, track }) =>
      editProject(id, (draft) => addTrack(draft, timelineId, track)),
  );

  server.registerTool(
    "update_track",
    {
      title: "Update a track",
      description:
        "Change a track's id, target, property, keyframes (the whole list), stagger or path. Each field given replaces the old one; null removes stagger or path.",
      inputSchema: { projectId, timelineId: z.string(), trackId: z.string(), changes },
      annotations: edit,
    },
    ({ projectId: id, timelineId, trackId, changes: fields }) =>
      editProject(id, (draft) => updateTrack(draft, timelineId, trackId, fields)),
  );

  server.registerTool(
    "remove_track",
    {
      title: "Remove a track",
      description: "Remove a track from a timeline.",
      inputSchema: { projectId, timelineId: z.string(), trackId: z.string() },
      annotations: { ...edit, destructiveHint: true },
    },
    ({ projectId: id, timelineId, trackId }) =>
      editProject(id, (draft) => removeTrack(draft, timelineId, trackId)),
  );

  /* ------------------------------------------------------------ keyframes */

  server.registerTool(
    "set_keyframe",
    {
      title: "Set a keyframe",
      description:
        "Add a key { t, v, ease? } to a track, or replace the key at the same time. Keys are kept in time order. `ease` shapes the segment that starts at this key.",
      inputSchema: {
        projectId,
        timelineId: z.string(),
        trackId: z.string(),
        keyframe: object.describe(
          "{ t: whole ms, v: number, hex colour or path data, ease?: preset, [x1, y1, x2, y2] or spring }",
        ),
      },
      annotations: edit,
    },
    ({ projectId: id, timelineId, trackId, keyframe }) =>
      editProject(id, (draft) => setKeyframe(draft, timelineId, trackId, keyframe)),
  );

  server.registerTool(
    "remove_keyframe",
    {
      title: "Remove a keyframe",
      description: "Remove the key at time t (ms) from a track.",
      inputSchema: { projectId, timelineId: z.string(), trackId: z.string(), t: z.number() },
      annotations: { ...edit, destructiveHint: true },
    },
    ({ projectId: id, timelineId, trackId, t }) =>
      editProject(id, (draft) => removeKeyframe(draft, timelineId, trackId, t)),
  );

  /* ------------------------------------------------------------ files */

  server.registerTool(
    "open_project_file",
    {
      title: "Open a project file",
      description: `Open a ${BRAND.projectFileExtension} file (file access is restricted to ${cwd}). Older schema versions are migrated. An invalid file still opens, with its issues, so it can be fixed.`,
      inputSchema: { path: z.string() },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ path }) =>
      run(async () => {
        const file = await resolvePath(cwd, path);
        const { doc, fileDigest } = await readDocument(file);
        if (
          !doc ||
          typeof doc !== "object" ||
          !Object.hasOwn(doc, "schemaVersion") ||
          !["project", "elements", "timelines"].some((field) => Object.hasOwn(doc, field))
        ) {
          throw new FileError(`${file} does not look like a Motion Studio project.`);
        }
        const validation = validate(doc);
        // A valid file opens migrated to the current version, defaults filled in.
        const draft = toDraft(validation.ok ? validation.project : doc);
        const name = typeof draft.project?.name === "string" ? draft.project.name : "project";
        return {
          projectId: workspace.open(draft, name, file, fileDigest),
          file,
          validation: report(validation),
        };
      }),
  );

  server.registerTool(
    "save_project_file",
    {
      title: "Save a project file",
      description: `Save an open project as a ${BRAND.projectFileExtension} file that the editor opens (File → Open). Saves to the file it was opened from when path is left out. Only a valid project is saved. An existing file other than the one it was opened from is replaced only with overwrite: true.`,
      inputSchema: {
        projectId,
        path: z.string().optional(),
        includeRevision: z
          .boolean()
          .default(false)
          .describe("Report the revision written and whether it is still current."),
        overwrite: z.boolean().default(false),
      },
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    },
    ({ projectId: id, path, overwrite, includeRevision }) =>
      run(async () => {
        const entry = workspace.get(id);
        const revision = entry.revision;
        if (path === undefined && entry.file === undefined) {
          throw new EditError("This project has no file yet: pass a path.");
        }
        const file =
          path === undefined ? await resolvePath(cwd, entry.file!) : await projectPath(cwd, path);
        if (workspace.get(id) !== entry || revision !== entry.revision)
          throw new EditError("STALE_REVISION: Recheck the document before saving.");
        if (saving.has(file))
          throw new FileError("SAVE_IN_PROGRESS: Wait for the current save before retrying.");
        const validation = validate(entry.draft);
        if (!validation.ok) {
          throw new EditError(
            JSON.stringify(
              {
                saved: false,
                reason: "The project isn't valid; fix these first.",
                ...report(validation),
              },
              null,
              2,
            ),
          );
        }
        saving.add(file);
        try {
          const fileDigest = await writeProjectFile(file, validation.project, {
            expectedDigest: file === entry.file ? entry.fileDigest : undefined,
            overwrite: overwrite || file === entry.file,
          });
          if (workspace.get(id) === entry) workspace.setFile(id, file, fileDigest);
          return {
            saved: true,
            file,
            ...(includeRevision && { revision, current: revision === entry.revision }),
          };
        } finally {
          saving.delete(file);
        }
      }),
  );

  /* ------------------------------------------------------------ export */

  const option = <T extends string>(values: T[]) => z.enum(values as [T, ...T[]]).optional();
  const unique = <K extends keyof ExportOptions>(key: K) => [
    ...new Set(EXPORT_TARGETS.map((t) => t[key])),
  ];

  server.registerTool(
    "render_scene",
    {
      title: "Render local scene evidence",
      description:
        "Capture reference or standalone Vanilla WAAPI frames. Use get_project with includeRevision first. Requires the operator's local inspection runner. Saves report.json in the workspace. Only artifact compares generated code.",
      inputSchema: visualSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async (args, extra) => {
      let image: string | undefined;
      const result = await run(async () => {
        const entry = workspace.get(args.projectId);
        if (entry.revision !== args.revision)
          return { status: "incomplete", reason: "Stale revision. Refresh get_project." };
        const validated = validate(entry.draft);
        if (!validated.ok) return { status: "incomplete", validation: report(validated) };
        const evidence = await renderScene({
          project: validated.project,
          request: args,
          cwd,
          signal: extra.signal,
          current: () => workspace.get(args.projectId).revision === args.revision,
        });
        if (!("image" in evidence)) return evidence;
        const { image: png, ...metadata } = evidence;
        image = png;
        return metadata;
      });
      if (image) result.content.push({ type: "image", mimeType: "image/png", data: image });
      return result;
    },
  );

  server.registerTool(
    "inspect_export",
    {
      title: "Inspect a generated WAAPI binding",
      description: localRunner()
        ? "Measure the generated binding on local button fixtures. Failure frames are saved inside the workspace."
        : "Unavailable until the operator enables local Playwright. Ordinary exports remain available.",
      inputSchema: {
        projectId,
        target: z.enum(["vanilla-css-waapi-js", "react-css-waapi-ts"]),
        widths: z
          .array(z.number().int().min(320).max(1920))
          .min(1)
          .max(3)
          .default([375, 768, 1440]),
        reducedMotion: z.boolean().default(false),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    (args, extra) =>
      run(async () => {
        const entry = workspace.get(args.projectId);
        const revision = entry.revision;
        const result = validate(entry.draft);
        if (!result.ok) return { status: "incomplete", validation: report(result) };
        const evidence = await inspectExport({
          project: result.project,
          options: targetById(args.target),
          cwd,
          widths: args.widths,
          reduced: args.reducedMotion,
          signal: extra.signal,
        });
        if (entry.revision !== revision || workspace.get(args.projectId) !== entry)
          return { status: "incomplete", reason: "Project changed during inspection. Run again." };
        return { ...evidence, revision };
      }),
  );

  server.registerTool(
    "export_project",
    {
      title: "Export a project as code",
      description:
        'Generate a runnable project for one export target, formatted with Prettier: pass `target` ("react-tailwind-motion-ts") or any of framework, styling, engine and language (the rest default to vanilla, css, gsap, js). With outDir, writes the files there; otherwise returns them (`contents`: "main" returns the animation file only, "all" every file). Reports engine issues, packages to install and hidden layers left out.',
      inputSchema: {
        projectId,
        mode: z
          .enum(["standalone", "component", "binding"])
          .default("standalone")
          .describe(
            "Component copies only integration files. Experimental binding requires Vanilla CSS WAAPI JS or React CSS WAAPI TS.",
          ),
        target: z.string().optional().describe('A target id, "framework-styling-engine-language".'),
        framework: option(unique("framework")),
        styling: option(unique("styling")),
        engine: option(unique("engine")),
        language: option(unique("language")),
        noScript: noScriptConstraint,
        images: z
          .enum(["embedded", "separate"])
          .default("embedded")
          .describe("Separate image files require outDir."),
        acceptReview: z
          .string()
          .optional()
          .describe(
            "After reviewing approximations, pass the reviewToken from validate_project for the same project, target and constraints.",
          ),
        outDir: z
          .string()
          .min(1)
          .optional()
          .describe(`Folder within ${cwd} to write the export into.`),
        overwrite: z
          .boolean()
          .default(false)
          .describe("Write into a folder that already has files."),
        contents: z.enum(["none", "main", "all"]).optional(),
      },
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    },
    (args) =>
      run(async () => {
        const options: ExportOptions =
          args.target !== undefined
            ? targetById(args.target)
            : {
                framework: args.framework ?? DEFAULT_EXPORT_OPTIONS.framework,
                styling: args.styling ?? DEFAULT_EXPORT_OPTIONS.styling,
                engine: args.engine ?? DEFAULT_EXPORT_OPTIONS.engine,
                language: args.language ?? DEFAULT_EXPORT_OPTIONS.language,
              };
        if (!EXPORT_TARGETS.some((t) => targetId(t) === targetId(options))) {
          throw new EditError(
            `"${targetId(options)}" isn't an export target (CSS Modules are for React and Vue). get_reference with topic "exports" lists them all.`,
          );
        }
        const validation = validate(workspace.get(args.projectId).draft);
        if (!validation.ok) {
          throw new EditError(
            JSON.stringify(
              {
                exported: false,
                reason: "The project isn't valid; fix these first.",
                ...report(validation),
              },
              null,
              2,
            ),
          );
        }
        if (args.images === "separate" && !args.outDir)
          throw new EditError("Separate image files require outDir.");
        const check = exportCheck(
          validation.project,
          { ...options, images: args.images },
          args.noScript,
        );
        if (
          check.analysis.decision === "block" ||
          (check.analysis.decision === "review" && args.acceptReview !== check.reviewToken)
        ) {
          throw new DeliveryError({ exported: false, ...check });
        }
        const output = { ...options, images: args.images };
        const policy = {
          noScript: args.noScript,
          acceptApproximation: check.analysis.decision === "review",
        };
        const bundle =
          args.mode === "standalone"
            ? await formatBundle(exportProject(validation.project, output, policy))
            : await createDelivery(validation.project, output, args.mode, policy).catch(
                (error: Error) => {
                  throw new EditError(error.message);
                },
              );
        const outDir = args.outDir === undefined ? undefined : await resolvePath(cwd, args.outDir);
        const written = outDir
          ? await writeBundle(cwd, outDir, bundle, { overwrite: args.overwrite })
          : undefined;
        const contents = args.contents ?? (written ? "none" : "main");
        return {
          target: targetId(options),
          ...("manifest" in bundle && { manifest: bundle.manifest }),
          name: bundle.name,
          main: bundle.main,
          buildFree: bundle.buildFree,
          install: bundle.install,
          issues: bundle.issues,
          leftOut: bundle.leftOut,
          analysis: check.analysis,
          ...(bundle.imageAssets && {
            imageAssets: {
              kept: bundle.imageAssets.kept,
              files: bundle.imageAssets.files.map(({ path, mimeType, bytes }) => ({
                path,
                mimeType,
                bytes: bytes.byteLength,
              })),
            },
          }),
          ...(written && { outDir, written }),
          files: bundle.files.map((file) => ({
            path: file.path,
            language: file.language,
            bytes: Buffer.byteLength(file.contents),
            ...((contents === "all" || (contents === "main" && file.path === bundle.main)) && {
              contents: file.contents,
            }),
          })),
        };
      }),
  );

  /* ------------------------------------------------------------ resources */

  for (const item of catalog) {
    server.registerResource(
      "catalog-" + item.id,
      "motion-studio://catalog/" + item.id,
      { title: item.name, mimeType: "application/json" },
      (uri) => ({
        contents: [
          { uri: uri.href, mimeType: "application/json", text: JSON.stringify(detail(item.id)) },
        ],
      }),
    );
  }
  server.registerResource(
    "reference",
    "motion-studio://reference",
    {
      title: `${BRAND.name} project format`,
      description:
        "The schema summary: elements, styles, properties, eases, stagger, triggers, rules and export targets.",
      mimeType: "text/markdown",
    },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: SCHEMA_SUMMARY }] }),
  );

  server.registerResource(
    "guidance",
    "motion-studio://guidance",
    {
      title: "Making good animation",
      description: "The workflow, motion-design guidance and the feature tour as worked examples.",
      mimeType: "text/markdown",
    },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: GUIDANCE }] }),
  );

  server.registerResource(
    "project-schema",
    "motion-studio://schema/project.json",
    {
      title: "Project JSON Schema",
      description:
        "The project file's JSON Schema (input form). Cross-file rules are checked by validate_project.",
      mimeType: "application/schema+json",
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/schema+json",
          text: JSON.stringify(projectJsonSchema(), null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    "sample",
    new ResourceTemplate("motion-studio://samples/{id}", {
      list: () => ({
        resources: listSamples().map((sample) => ({
          uri: `motion-studio://samples/${sample.id}`,
          name: sample.id,
          title: sample.name,
          description: `${sample.kind === "tour" ? "Feature tour" : "Sample"}: ${sample.about ?? sample.name}`,
          mimeType: "application/json",
        })),
      }),
      complete: { id: (value) => SAMPLE_IDS.filter((id) => id.startsWith(value)) },
    }),
    {
      title: "Sample projects",
      description: "The samples and feature tour as project files.",
      mimeType: "application/json",
    },
    (uri, { id }) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(getSample(String(id)), null, 2),
        },
      ],
    }),
  );

  /* ------------------------------------------------------------ prompts */

  server.registerPrompt(
    "design-animation",
    {
      title: "Design an animation",
      description: `Make a ${BRAND.name} animation from a brief, validate it, save it and export it.`,
      argsSchema: {
        brief: z.string().describe("What to animate and how it should feel."),
        target: z
          .string()
          .optional()
          .describe('Export target, e.g. "react-css-motion-ts". Optional.'),
        file: z
          .string()
          .optional()
          .describe(`Where to save the ${BRAND.projectFileExtension} file. Optional.`),
      },
    },
    ({ brief, target, file }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Design a ${BRAND.name} animation for this brief:\n\n${brief}`,
              "Follow the guidance and use the reference below. Look at the closest feature tour sample with get_sample before you start. Build the project with create_project and the element, timeline, track and keyframe tools; validate_project after each step and fix every issue before moving on.",
              file
                ? `When it's valid, save it with save_project_file to ${file}.`
                : "When it's valid, save it with save_project_file so it opens in the editor.",
              target
                ? `Then export it with export_project to the "${target}" target and report any engine issues.`
                : "Then ask which stack to export it for, or export the build-free vanilla-css-gsap-js target.",
              GUIDANCE,
              SCHEMA_SUMMARY,
            ].join("\n\n"),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "learn-from-tour",
    {
      title: "Learn from a feature tour sample",
      description:
        "Walk through one feature tour sample: what each labelled layer shows and the settings that make it.",
      argsSchema: { sample: z.enum(TOUR_IDS) },
    },
    ({ sample }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Here is the ${BRAND.name} feature tour sample "${sample}". Each demonstration has a label layer and, below it, a "-setting" text layer quoting the setting that makes it. Explain how each setting produces its motion, pointing at the tracks and triggers involved, so the same patterns can be reused in new projects.\n\n${REFERENCE.guidance}`,
          },
        },
        {
          role: "user",
          content: {
            type: "resource",
            resource: {
              uri: `motion-studio://samples/${sample}`,
              mimeType: "application/json",
              text: JSON.stringify(getSample(sample), null, 2),
            },
          },
        },
      ],
    }),
  );

  return server;
}
