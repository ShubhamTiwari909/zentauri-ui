import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { z } from "zod";
import { Denied, secret, type Repository, type Identity } from "./store";
import { type Provider, scopes } from "./identity";
import { hosted } from "./hosted";

const id = z.string().min(1).max(128);
const action = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("list") }),
  z.strictObject({ action: z.literal("get"), projectId: id }),
  z.strictObject({
    action: z.literal("save"),
    project: z.unknown(),
    base: z.strictObject({ projectId: id, revision: z.int().nonnegative() }).optional(),
  }),
  z.strictObject({
    action: z.literal("invite"),
    projectId: id,
    email: z.email(),
    role: z.enum(["viewer", "editor"]),
  }),
  z.strictObject({ action: z.literal("accept"), code: z.string().max(128) }),
  z.strictObject({ action: z.literal("revoke"), projectId: id, grant: id }),
  z.strictObject({ action: z.literal("members"), projectId: id }),
]);
function editor(db: Repository, user: Identity, input: unknown) {
  const parsed = action.safeParse(input);
  if (!parsed.success) throw new Denied(400, "Invalid request");
  const a = parsed.data;
  switch (a.action) {
    case "list":
      return db.list(user);
    case "get":
      return db.get(user, a.projectId);
    case "save":
      return db.save(user, a.project, a.base);
    case "members":
      return db.members(user, a.projectId);
    case "accept":
      db.accept(user, a.code);
      return db.list(user);
    case "invite":
      return db.invite(user, a.projectId, a.email, a.role);
    case "revoke":
      db.revoke(user, a.projectId, a.grant);
      return db.members(user, a.projectId);
  }
}

async function read(req: IncomingMessage) {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") throw new Denied(415);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 3 * 1024 * 1024) throw new Denied(413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new Denied(400);
  }
}

// A fresh key per host gives encrypted handles the same lifetime as the
// in-memory session and PKCE maps. OAuth credentials never enter a cookie.
function cookieCodec(origin: string) {
  const key = randomBytes(32);
  const context = Buffer.from(origin);
  return {
    seal(id: string) {
      const nonce = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, nonce);
      cipher.setAAD(context);
      const ciphertext = Buffer.concat([cipher.update(id, "utf8"), cipher.final()]);
      return Buffer.concat([nonce, ciphertext, cipher.getAuthTag()]).toString("base64url");
    },
    open(value: string) {
      if (!value || value.length > 128) return "";
      const bytes = Buffer.from(value, "base64url");
      if (bytes.length <= 28 || bytes.toString("base64url") !== value) return "";
      try {
        const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12), {
          authTagLength: 16,
        });
        decipher.setAAD(context);
        decipher.setAuthTag(bytes.subarray(-16));
        return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]).toString(
          "utf8",
        );
      } catch {
        // An invalid handle is equivalent to a missing session.
        return "";
      }
    },
  };
}

export function createHost(origin: string, provider: Provider, repo: Repository) {
  const base = new URL(origin);
  const secure = base.protocol === "https:";
  if (!secure && base.hostname !== "127.0.0.1") throw Error("HTTPS required");
  const cookieName = "__Host-motion";
  const handles = cookieCodec(origin);
  const metadata = origin + "/.well-known/oauth-protected-resource/mcp";
  const sessions = new Map<
    string,
    { token: string; sub: string; email: string; csrf: string; expires: number }
  >();
  const flows = new Map<string, { state: string; verifier: string; expires: number }>();
  let reset = 0,
    budget = 0;
  return createServer({ requestTimeout: 15000 }, async (req, res) => {
    let path = "";
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const json = (data: unknown, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const redirect = (location: string) => {
      res.writeHead(302, { location });
      res.end();
    };
    const cookie = (id: string, age: number) =>
      res.setHeader(
        "Set-Cookie",
        cookieName +
          "=" +
          (age === 0 ? "" : handles.seal(id)) +
          "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" +
          age,
      );
    const key = handles.open(
      req.headers.cookie
        ?.split(/; */)
        .find((x) => x.startsWith(cookieName + "="))
        ?.slice(cookieName.length + 1) ?? "",
    );
    const now = Date.now();
    try {
      if (!req.url?.startsWith("/")) throw new Denied(400);
      const url = new URL(origin + req.url);
      path = url.pathname;
      if (
        req.headers.host !== base.host ||
        url.origin !== origin ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        throw new Denied();
      if (now >= reset) {
        reset = now + 60000;
        budget = 600;
      }
      if (--budget < 0) throw new Denied(429);
      for (const map of [sessions, flows])
        for (const [id, v] of map) if (v.expires <= now) map.delete(id);
      if (req.method === "GET" && path === "/.well-known/oauth-protected-resource/mcp") {
        json({
          resource: origin + "/mcp",
          authorization_servers: [provider.issuer],
          scopes_supported: scopes,
        });
        return;
      }
      if (req.method === "GET" && path === "/cloud/login") {
        if (flows.size >= 100) throw new Denied(429);
        const id = secret(),
          verifier = secret(),
          state = secret();
        flows.set(id, { verifier, state, expires: now + 300000 });
        sessions.delete(key);
        cookie(id, 300);
        redirect(await provider.authorize(state, verifier));
        return;
      }
      if (req.method === "GET" && path === "/cloud/callback") {
        const flow = flows.get(key);
        flows.delete(key);
        if (!flow || url.searchParams.get("state") !== flow.state) throw new Denied(401);
        const token = await provider.redeem(url, flow.state, flow.verifier);
        const user = await provider.authenticate(token, true);
        const id = secret();
        sessions.set(id, {
          token,
          sub: user.sub,
          email: user.email,
          csrf: secret(),
          expires: Math.min(user.expires, now + 3600000),
        });
        cookie(id, 3600);
        redirect(origin + "/");
        return;
      }
      if (path === "/mcp") {
        const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
        if (!token) throw new Denied(401);
        const user = await provider.authenticate(token, false);
        if (req.method !== "POST") throw new Denied(405);
        const payload = await read(req);
        if (!payload || Array.isArray(payload) || typeof payload !== "object")
          throw new Denied(400);
        await hosted(req, res, payload, repo, user);
        return;
      }
      if (path !== "/cloud/api" || req.method !== "POST") throw new Denied(404);
      if (req.headers.origin !== origin || req.headers["x-studio-request"] !== "editor")
        throw new Denied();
      const payload = await read(req);
      const session = sessions.get(key);
      if (!session || session.expires <= Date.now()) throw new Denied(401);
      if (req.headers["x-session"] && req.headers["x-session"] !== session.csrf)
        throw new Denied(401);
      if (
        !req.headers["x-session"] &&
        !z.strictObject({ action: z.literal("list") }).safeParse(payload).success
      )
        throw new Denied();
      if (z.strictObject({ action: z.literal("logout") }).safeParse(payload).success) {
        sessions.delete(key);
        cookie("", 0);
        json({ ok: true });
        return;
      }
      const user = await provider.authenticate(session.token, true);
      if (
        sessions.get(key) !== session ||
        session.expires <= Date.now() ||
        session.sub !== user.sub ||
        session.email !== user.email
      )
        throw new Denied(401);
      res.setHeader("X-Session", session.csrf);
      json(repo.transaction(() => editor(repo, user, payload)));
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      const status = error instanceof Denied ? error.status : 503;
      if (path === "/mcp" && status === 401)
        res.setHeader("WWW-Authenticate", 'Bearer resource_metadata="' + metadata + '"');
      json({ error: error instanceof Denied ? error.message : "Cloud unavailable" }, status);
    }
  });
}
