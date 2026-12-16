import { it, expect, afterEach, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Repository, Denied, type Identity } from "./store";
import project from "../../../examples/static-site/button.motionstudio.json";
import launch from "../../../packages/fixtures/src/choreography/launch.motionstudio.json";
import sequence from "../../../packages/fixtures/src/choreography/sequence.json";
import { batchSchema } from "../../../packages/mcp/src/operations";

const user = (sub: string): Identity => ({
  sub,
  email: sub + "@example.org",
  expires: Date.now() + 3600000,
  client: "web",
  scopes: ["projects:read", "projects:write"],
});
const owner = user("owner"),
  editor = user("editor"),
  viewer = user("viewer");
const open = () => new Repository(":memory:", "test", owner);
let db = open();
afterEach(() => {
  db.close();
  db = open();
});

it("allows only invited projects and binds redemption to one address, subject and use", () => {
  const a = db.save(owner, project),
    b = db.save(owner, project);
  expect(a.projectId).not.toEqual(b.projectId);
  expect(() => db.list(user("unknown"))).toThrow(Denied);
  const { code } = db.invite(owner, a.projectId, editor.email, "editor");
  expect(() => db.accept(viewer, code)).toThrow();
  db.accept(editor, code);
  expect(() => db.accept(editor, code)).toThrow();
  expect(db.list(editor).projects).toHaveLength(1);
  expect(() => db.get(editor, b.projectId)).toThrow();
  expect(() => db.get({ ...editor, email: "other@example.org" }, a.projectId)).toThrow();
  expect(() => db.get({ ...editor, sub: "new-account" }, a.projectId)).toThrow();
  expect(() => db.invite(editor, a.projectId, viewer.email, "editor")).toThrow();
  expect(() => db.save(editor, project)).toThrow();
  expect(() => db.save({ ...editor, scopes: ["projects:read"] }, project, a)).toThrow();
  db.accept(viewer, db.invite(owner, a.projectId, viewer.email, "viewer").code);
  expect(db.get(viewer, a.projectId).revision).toBe(0);
  expect(() => db.save(viewer, project, a)).toThrow();
  expect(db.save(editor, project, a).revision).toBe(1);
  expect(() => db.save(owner, project, a)).toThrow(/Revision changed/);
});
it("isolates review caches by principal/client, retries safely and revokes grants immediately", () => {
  const { projectId } = db.save(owner, project);
  db.accept(editor, db.invite(owner, projectId, editor.email, "editor").code);
  const args = batchSchema.parse({
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "preview",
    operations: [{ op: "scaleTime", timelineId: "intro", factor: 1.5 }],
  });
  const preview = db.apply(editor, args);
  expect(preview.ok).toBe(true);
  const commit = batchSchema.parse({
    ...args,
    requestId: "commit",
    dryRun: false,
    candidateDigest: preview.candidateDigest,
  });
  expect(db.apply(owner, commit).ok).toBe(false);
  expect(db.apply({ ...editor, client: "other" }, commit).ok).toBe(false);
  const result = db.apply(editor, commit);
  expect(result.revision).toBe(1);
  expect(db.apply(editor, commit)).toEqual(result);
  const next = { ...args, baseRevision: 1 };
  const second = db.apply(editor, next);
  db.revoke(owner, projectId, String(db.members(owner, projectId)[0]!.id));
  const pending = batchSchema.parse({
    ...next,
    requestId: "finish",
    dryRun: false,
    candidateDigest: second.candidateDigest,
  });
  expect(() => db.apply(editor, pending)).toThrow(Denied);
  db.accept(editor, db.invite(owner, projectId, editor.email, "editor").code);
  expect(db.apply(editor, pending).ok).toBe(false);
  expect(db.get(owner, projectId).revision).toBe(1);
});
it("persists immutable revisions across restarts and refuses another issuer or owner", () => {
  const dir = mkdtempSync(join(tmpdir(), "motion-access-"));
  const path = join(dir, "store.db");
  try {
    const repo = new Repository(path, "issuer", owner);
    const a = repo.save(owner, project);
    repo.save(owner, project, a);
    repo.close();
    expect(() => new Repository(path, "other", owner)).toThrow();
    expect(() => new Repository(path, "issuer", viewer)).toThrow();
    const reopened = new Repository(path, "issuer", owner);
    expect(reopened.get(owner, a.projectId).revision).toBe(1);
    reopened.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("expires invitations and rejects expired identities without writing", () => {
  const initial = db.save(owner, project);
  const { code } = db.invite(owner, initial.projectId, editor.email, "editor");
  vi.useFakeTimers();
  try {
    vi.setSystemTime(Date.now() + 25 * 3600000);
    expect(() => db.accept(user("editor"), code)).toThrow(Denied);
    expect(() => db.save(owner, project, initial)).toThrow(Denied);
    expect(db.get(user("owner"), initial.projectId).revision).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

it("lets an invited editor bake a reviewed sequence while viewers retain read-only access", () => {
  const { projectId } = db.save(owner, launch);
  db.accept(editor, db.invite(owner, projectId, editor.email, "editor").code);
  db.accept(viewer, db.invite(owner, projectId, viewer.email, "viewer").code);
  const args = batchSchema.parse({
    version: 1,
    projectId,
    baseRevision: 0,
    requestId: "plan",
    operations: [{ op: "composeSequence", ...sequence }],
  });
  const preview = db.apply(editor, args);
  expect(preview).toMatchObject({ ok: true, revision: 0, sequences: [{ durationMs: 1700 }] });
  expect(db.get(viewer, projectId).revision).toBe(0);
  const commit = batchSchema.parse({
    ...args,
    dryRun: false,
    requestId: "bake",
    candidateDigest: preview.candidateDigest,
  });
  expect(() => db.apply(viewer, commit)).toThrow(Denied);
  expect(db.apply(editor, commit).revision).toBe(1);
  expect(db.get(viewer, projectId).project.timelines[0]!.tracks[2]!.keyframes.at(-1)!.t).toBe(1700);
});
