import { isEffect } from "./effects";
import type { z } from "zod";
import { ProjectSchema, SCHEMA_VERSION, type Project } from "./schema";

/**
 * One function per version bump: MIGRATIONS[n] turns a version-n document into version n + 1.
 */
const MIGRATIONS: Record<number, (doc: Record<string, unknown>) => Record<string, unknown>> = {
  /** v10 → v11: existing artboards keep their flat coordinate system. */
  10: (doc) => doc,
  /** v9 → v10: an absent behavior keeps the original markup and timelines. */
  9: (doc) => doc,
  /** v8 → v9: effect tracks and endpoint data are optional. */
  8: (doc) => doc,
  /** v7 → v8: omitted playback retains a single normal pass. */
  7: (doc) => doc,
  /** v6 → v7: locked and hidden layers, and splitting text by line, are additions. */
  6: (doc) => doc,
  /** v5 → v6: text styling, image fit, effects, per-side borders and outlines are additions. */
  5: (doc) => doc,
  /** v4 → v5: paths, the draw property, and scroll and in-view triggers are additions. */
  4: (doc) => doc,
  /** v3 → v4: springs, stagger and hover and click triggers are all additions; v3 is valid v4. */
  3: (doc) => doc,
  /** v2 → v3: frame rotation, groups and new style fields are all optional, so v2 is valid v3. */
  2: (doc) => doc,
  /** v1 → v2: timelines gain a markers list (ADR 0005). */
  1: (doc) => ({
    ...doc,
    timelines: Array.isArray(doc.timelines)
      ? doc.timelines.map((timeline) =>
          typeof timeline === "object" && timeline !== null && !("markers" in timeline)
            ? { ...timeline, markers: [] }
            : timeline,
        )
      : doc.timelines,
  }),
};

export class ProjectLoadError extends Error {
  constructor(
    message: string,
    readonly issues: readonly z.core.$ZodIssue[] = [],
  ) {
    super(message);
    this.name = "ProjectLoadError";
  }
}

export type LoadResult = { ok: true; project: Project } | { ok: false; error: ProjectLoadError };

/** Migrate any supported older version to the current one, then validate. Never throws. */
export function loadProject(input: unknown): LoadResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: new ProjectLoadError("A project file must contain a JSON object.") };
  }

  let doc = input as Record<string, unknown>;
  const version = doc.schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    return { ok: false, error: new ProjectLoadError("The file has no valid schemaVersion.") };
  }
  if (version > SCHEMA_VERSION) {
    return {
      ok: false,
      error: new ProjectLoadError(
        `This project uses schema version ${version}, which is newer than this editor supports (${SCHEMA_VERSION}). Update the editor to open it.`,
      ),
    };
  }

  if (version < 11 && doc.depth !== undefined)
    return { ok: false, error: new ProjectLoadError("Camera data requires schema version 11.") };
  if (
    version < 10 &&
    Array.isArray(doc.elements) &&
    doc.elements.some((el) => el?.behavior !== undefined)
  )
    return { ok: false, error: new ProjectLoadError("Native controls require schema version 10.") };
  if (
    version < 9 &&
    ((Array.isArray(doc.elements) && doc.elements.some((el) => el?.style?.effects !== undefined)) ||
      (Array.isArray(doc.timelines) &&
        doc.timelines.some(
          (t) =>
            Array.isArray(t?.tracks) &&
            t.tracks.some(
              (k: { property: string }) => typeof k?.property === "string" && isEffect(k.property),
            ),
        )))
  ) {
    return { ok: false, error: new ProjectLoadError("Effect tracks require schema version 9.") };
  }
  for (let from = version; from < SCHEMA_VERSION; from++) {
    const step = MIGRATIONS[from];
    if (!step) {
      return {
        ok: false,
        error: new ProjectLoadError(`No migration from schema version ${from}.`),
      };
    }
    doc = { ...step(doc), schemaVersion: from + 1 };
  }

  const parsed = ProjectSchema.safeParse(doc);
  if (!parsed.success) {
    return {
      ok: false,
      error: new ProjectLoadError(
        "The project file doesn't match the schema.",
        parsed.error.issues,
      ),
    };
  }
  return { ok: true, project: parsed.data };
}
