import { randomBytes, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { loadProject, type Project } from "@motion-studio/core";
import { applyBatch, type batchSchema } from "../../../packages/mcp/src/operations";
import { Workspace, toDraft } from "../../../packages/mcp/src/workspace";
import type { z } from "zod";

export type Identity = {
  sub: string;
  email: string;
  client: string;
  scopes: string[];
  expires: number;
};
export class Denied extends Error {
  constructor(
    readonly status = 403,
    message = "Access denied",
  ) {
    super(message);
  }
}
export const secret = () => randomBytes(32).toString("base64url");
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const ttl = 15 * 60_000;
const maxBytes = 2 * 1024 * 1024;
type Session = { workspace: Workspace; expires: number };
type Grant = {
  id: string;
  role: string;
  email: string;
  project: string;
  subject: string | null;
  expires: number;
};

// One database is bound to one issuer and owner. All writes and permission checks
// are synchronous inside the same immediate SQLite transaction.
export class Repository {
  private readonly db: DatabaseSync;
  private activePreview?: string;
  private readonly previews = new Map<string, Session>();
  constructor(
    path: string,
    issuer: string,
    private owner: { sub: string; email: string },
  ) {
    const db = (this.db = new DatabaseSync(path));
    db.exec(`
 PRAGMA max_page_count=65536;
 CREATE TABLE IF NOT EXISTS installation (id INTEGER PRIMARY KEY CHECK(id=1), identity TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS revisions (project TEXT, revision INTEGER, name TEXT, body TEXT, PRIMARY KEY(project,revision));
 CREATE TABLE IF NOT EXISTS grants (id TEXT PRIMARY KEY, project TEXT, email TEXT, role TEXT, subject TEXT, digest TEXT UNIQUE, expires INTEGER, UNIQUE(project,email));
 CREATE TABLE IF NOT EXISTS audit (at INTEGER, actor TEXT, client TEXT, action TEXT, project TEXT, revision INTEGER, result TEXT);
 `);
    const key = JSON.stringify([issuer, owner.sub, owner.email]);
    db.prepare("INSERT OR IGNORE INTO installation VALUES(1,?)").run(key);
    if (db.prepare("SELECT identity FROM installation").get()?.identity !== key) {
      db.close();
      throw Error("Owner or issuer does not match database");
    }
  }
  close() {
    this.db.close();
    this.previews.clear();
  }
  transaction<T>(fn: () => T) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      if (this.activePreview) this.previews.delete(this.activePreview);
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
      throw error;
    } finally {
      delete this.activePreview;
    }
  }
  private audit(user: Identity, action: string, project: string, revision = 0, result = "ok") {
    this.db
      .prepare("INSERT INTO audit VALUES(?,?,?,?,?,?,?)")
      .run(Date.now(), hash(user.sub), user.client, action, project, revision, result);
  }
  isOwner(user: Identity) {
    return user.sub === this.owner.sub && user.email === this.owner.email;
  }
  private require(user: Identity, scope: string) {
    if (user.expires <= Date.now()) throw new Denied(401);
    if (!user.scopes.includes(scope)) throw new Denied();
  }
  private access(user: Identity, id: string, edit = false) {
    this.require(user, "projects:read");
    if (edit) this.require(user, "projects:write");
    if (this.isOwner(user)) return "owner";
    const grant = this.db
      .prepare("SELECT id,role FROM grants WHERE project=? AND subject=? AND email=?")
      .get(id, user.sub, user.email);
    if (!grant || (edit && grant.role !== "editor")) throw new Denied();
    return String(grant.id);
  }
  list(user: Identity) {
    this.require(user, "projects:read");
    const owner = this.isOwner(user);
    if (
      !owner &&
      !this.db.prepare("SELECT 1 FROM grants WHERE subject=? AND email=?").get(user.sub, user.email)
    )
      throw new Denied();
    return {
      owner,
      projects: this.db
        .prepare(
          `SELECT r.project AS projectId,r.name,r.revision,coalesce(g.role,'owner') AS role
 FROM revisions r LEFT JOIN grants g ON g.project=r.project AND g.subject=? AND g.email=?
 WHERE (? OR g.id IS NOT NULL) AND r.revision=(SELECT max(revision) FROM revisions WHERE project=r.project) ORDER BY r.name,r.project`,
        )
        .all(user.sub, user.email, Number(owner)),
    };
  }
  private latest(id: string) {
    const row = this.db
      .prepare("SELECT revision,body FROM revisions WHERE project=? ORDER BY revision DESC LIMIT 1")
      .get(id);
    if (!row) throw new Denied(404, "Missing project");
    return {
      projectId: id,
      revision: Number(row.revision),
      project: JSON.parse(String(row.body)) as Project,
    };
  }
  get(user: Identity, id: string) {
    this.access(user, id);
    const result = this.latest(id);
    this.audit(user, "read", id, result.revision);
    return result;
  }
  private append(user: Identity, id: string, revision: number, project: Project) {
    const body = JSON.stringify(project);
    if (Buffer.byteLength(body) > maxBytes) throw new Denied(413, "Project exceeds 2 MiB");
    this.db
      .prepare("INSERT INTO revisions VALUES(?,?,?,?)")
      .run(id, revision, project.project.name, body);
    this.audit(user, "save", id, revision);
    return { projectId: id, revision };
  }
  save(user: Identity, input: unknown, base?: { projectId: string; revision: number }) {
    const id = base?.projectId ?? "p-" + randomBytes(16).toString("hex");
    if (!base && !this.isOwner(user)) throw new Denied();
    this.access(user, id, true);
    if (base && this.latest(id).revision !== base.revision)
      throw new Denied(
        409,
        "Revision changed. Your draft is intact. Download it before opening the latest revision.",
      );
    const result = loadProject(input);
    if (!result.ok) throw new Denied(400, "Invalid project");
    return this.append(user, id, base ? base.revision + 1 : 0, result.project);
  }
  members(user: Identity, id: string) {
    if (!this.isOwner(user)) throw new Denied();
    this.access(user, id, true);
    this.latest(id);
    return this.db
      .prepare(
        "SELECT id,email,role,subject IS NULL AS pending,expires FROM grants WHERE project=?",
      )
      .all(id);
  }
  invite(user: Identity, id: string, email: string, role: "viewer" | "editor") {
    if (this.members(user, id).some((x) => x.email === email) || email === user.email)
      throw new Denied(409, "Existing member or invitation. Revoke before replacing.");
    const code = secret();
    this.db
      .prepare("INSERT INTO grants VALUES(?,?,?,?,null,?,?)")
      .run(secret(), id, email, role, hash(code), Date.now() + 24 * 3600_000);
    this.audit(user, "invite", id);
    return { code };
  }
  accept(user: Identity, code: string) {
    this.require(user, "projects:read");
    const row = this.db
      .prepare("SELECT * FROM grants WHERE digest=? AND email=? AND subject IS NULL AND expires>?")
      .get(hash(code), user.email, Date.now()) as Grant | undefined;
    if (
      !row ||
      this.isOwner(user) ||
      user.sub === this.owner.sub ||
      user.email === this.owner.email
    )
      throw new Denied();
    this.db.prepare("UPDATE grants SET subject=?,digest=null WHERE id=?").run(user.sub, row.id);
    this.audit(user, "accept", row.project);
  }
  revoke(user: Identity, id: string, grant: string) {
    this.members(user, id);
    this.db.prepare("DELETE FROM grants WHERE id=? AND project=?").run(grant, id);
    this.audit(user, "revoke", id);
  }
  apply(user: Identity, args: z.infer<typeof batchSchema>) {
    const id = args.projectId;
    const grant = this.access(user, id, true);
    const current = this.latest(id);
    const now = Date.now();
    for (const [k, s] of this.previews) if (s.expires <= now) this.previews.delete(k);
    const key = JSON.stringify([user.sub, user.client, grant, id, args.baseRevision]);
    let session = this.previews.get(key);
    if (!session && args.baseRevision !== current.revision) throw new Denied(409, "Stale revision");
    if (!session) {
      if (this.previews.size >= 32) throw new Denied(429, "Preview capacity reached");
      const workspace = new Workspace();
      workspace.open(toDraft(current.project), id);
      workspace.get(id).revision = current.revision;
      session = { workspace, expires: now + ttl };
      this.previews.set(key, session);
    }
    // Stale previews cannot commit. Allow a retry of an already applied request
    // only if the current stored revision still matches this session's entry.
    const entry = session.workspace.get(id);
    if (
      current.revision !== entry.revision ||
      (args.dryRun && current.revision !== args.baseRevision)
    )
      throw new Denied(409, "Stale revision");
    if (this.db.isTransaction) this.activePreview = key;
    const result = applyBatch(session.workspace, args);
    if (result.ok && entry.revision !== current.revision) {
      this.save(user, entry.draft, { projectId: id, revision: current.revision });
    }
    this.audit(
      user,
      args.dryRun ? "preview" : "commit",
      id,
      entry.revision,
      result.ok ? "ok" : "rejected",
    );
    return result;
  }
}
