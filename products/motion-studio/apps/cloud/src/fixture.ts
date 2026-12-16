// Test-only loopback provider. Never imported by the host entry point.
import { createServer, type Server } from "node:http";
import { createHash } from "node:crypto";
import { once } from "node:events";
import * as oidc from "openid-client";
import { provider } from "./identity";
import { Repository } from "./store";
import { createHost } from "./server";

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error();
  return "http://127.0.0.1:" + addr.port;
}
export async function fixture(editor?: string) {
  let origin = "";
  let issuer = "";
  let challenge = "";
  let account = "owner";
  const auth = createServer(async (req, res) => {
    const url = new URL(req.url!, issuer);
    if (url.pathname === "/authorize") {
      const callback = new URL(url.searchParams.get("redirect_uri")!);
      challenge = url.searchParams.get("code_challenge")!;
      callback.searchParams.set("state", url.searchParams.get("state")!);
      callback.searchParams.set("code", "local-code");
      res.writeHead(302, { location: callback.href });
      res.end();
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    const params = new URLSearchParams(body);
    res.setHeader("content-type", "application/json");
    if (url.pathname === "/token") {
      if (
        params.get("code") !== "local-code" ||
        createHash("sha256")
          .update(params.get("code_verifier") ?? "")
          .digest("base64url") !== challenge
      ) {
        res.writeHead(400);
        res.end("{}");
        return;
      }
      res.end(JSON.stringify({ access_token: "web-" + account, token_type: "bearer" }));
      return;
    }
    const token = params.get("token");
    const sub = token === "unknown" ? "other" : token === "web-guest" ? "guest" : "owner";
    res.end(
      JSON.stringify({
        token_type: "Bearer",
        active: [
          "wrong",
          "issuer",
          "unverified",
          "unknown",
          "unauthorized",
          "expired",
          "owner",
          "web-owner",
          "web-guest",
        ].includes(token ?? ""),
        iss: token === "issuer" ? "https://invalid.example" : issuer,
        sub,
        scope: "projects:read projects:write",
        email: sub + "@example.org",
        email_verified: token !== "unverified",
        aud: token === "wrong" ? "different" : origin + "/mcp",
        client_id:
          token === "unauthorized" ? "untrusted" : token?.startsWith("web-") ? "web" : "agent",
        exp: Math.floor(Date.now() / 1000) + (token === "expired" ? -100 : 3600),
      }),
    );
  });
  issuer = await listen(auth);
  const config = new oidc.Configuration(
    {
      issuer,
      authorization_endpoint: issuer + "/authorize",
      token_endpoint: issuer + "/token",
      introspection_endpoint: issuer + "/introspect",
    },
    "web",
    "test-only",
  );
  oidc.allowInsecureRequests(config);
  const db = new Repository(":memory:", issuer, { sub: "owner", email: "owner@example.org" });
  const listener = createServer();
  const host = await listen(listener);
  origin = editor ?? host;
  const server = createHost(origin, provider(config, origin, ["agent"]), db);
  listener.on("request", (req, res) => server.emit("request", req, res));
  return {
    origin,
    host,
    guest() {
      account = "guest";
    },
    close() {
      for (const s of [auth, listener]) {
        s.close();
        s.closeAllConnections();
      }
      db.close();
    },
  };
}
