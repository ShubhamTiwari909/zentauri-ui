import {
  isInteractive,
  loadProject,
  projectDuration,
  timelineDuration,
  type Project,
} from "@motion-studio/core";

/** One problem, with the schema's message as it is and where it is in the document. */
export type ValidationIssue = {
  /** The schema's own message, verbatim. */
  message: string;
  /** JSON path, e.g. "timelines[0].tracks[1].keyframes[2].t". */
  path: string;
  /** The same place by id where there is one: 'timeline "intro" › track "card-y" › keyframes[2] › t'. */
  at: string;
  code: string;
  /** For a value that matched none of a union's options: what each option said. */
  options?: { message: string; path: string }[][];
};

export type ProjectSummary = {
  name: string;
  width: number;
  height: number;
  elements: number;
  /** Length of the load timelines together, in ms. */
  loadDurationMs: number;
  timelines: {
    id: string;
    name: string;
    trigger: string;
    tracks: number;
    durationMs: number;
    playback?: Project["timelines"][number]["playback"];
  }[];
};

export type Validation =
  | { ok: true; summary: ProjectSummary; project: Project }
  | { ok: false; message: string; issues: ValidationIssue[] };

type Path = readonly PropertyKey[];

const jsonPath = (path: Path) =>
  path
    .map((key, i) =>
      typeof key === "number" ? `[${key}]` : i === 0 ? String(key) : `.${String(key)}`,
    )
    .join("");

/** Find the id of the list item a path passes through, to name it the way the model wrote it. */
function readablePath(doc: unknown, path: Path): string {
  const parts: string[] = [];
  let at: unknown = doc;
  const NAMED: Record<string, string> = {
    elements: "element",
    timelines: "timeline",
    tracks: "track",
    markers: "marker",
  };
  for (let i = 0; i < path.length; i++) {
    const key = path[i]!;
    const next = path[i + 1];
    const child =
      at !== null && typeof at === "object" ? (at as Record<PropertyKey, unknown>)[key] : undefined;
    if (
      typeof key === "string" &&
      key in NAMED &&
      typeof next === "number" &&
      Array.isArray(child)
    ) {
      const item = child[next] as { id?: unknown } | undefined;
      const id = item && typeof item === "object" && typeof item.id === "string" ? item.id : null;
      parts.push(id ? `${NAMED[key]} "${id}"` : `${key}[${next}]`);
      at = item;
      i++;
      continue;
    }
    parts.push(typeof key === "number" ? `[${key}]` : String(key));
    at = child;
  }
  return parts.join(" › ").replace(/ › \[/g, "[") || "(document)";
}

type RawIssue = { message: string; path: Path; code: string; errors?: RawIssue[][] };

function toIssue(doc: unknown, issue: RawIssue): ValidationIssue {
  return {
    message: issue.message,
    path: jsonPath(issue.path),
    at: readablePath(doc, issue.path),
    code: issue.code,
    ...(issue.errors && {
      options: issue.errors.map((option) =>
        option.map((inner) => ({
          message: inner.message,
          path: jsonPath([...issue.path, ...inner.path]),
        })),
      ),
    }),
  };
}

export function summarize(project: Project): ProjectSummary {
  return {
    name: project.project.name,
    width: project.project.width,
    height: project.project.height,
    elements: project.elements.length,
    loadDurationMs: projectDuration(project),
    timelines: project.timelines.map((timeline) => ({
      id: timeline.id,
      name: timeline.name,
      trigger:
        timeline.trigger.type === "load" || timeline.trigger.type === "pin"
          ? timeline.trigger.type
          : `${timeline.trigger.type} on "${timeline.trigger.target}"`,
      tracks: timeline.tracks.length,
      durationMs: timelineDuration(timeline, project),
      ...(timeline.playback && { playback: timeline.playback }),
      ...(isInteractive(timeline) && { interactive: true }),
    })),
  };
}

/** Validate (and migrate) a document with core's loadProject, keeping its messages verbatim. */
export function validate(doc: unknown): Validation {
  const result = loadProject(doc);
  if (result.ok) return { ok: true, summary: summarize(result.project), project: result.project };
  return {
    ok: false,
    message: result.error.message,
    issues: (result.error.issues as unknown as RawIssue[]).map((issue) => toIssue(doc, issue)),
  };
}

/** The validation as a tool reports it: the project itself is left out. */
export function report(validation: Validation) {
  return validation.ok
    ? { valid: true, summary: validation.summary }
    : { valid: false, message: validation.message, issues: validation.issues };
}
